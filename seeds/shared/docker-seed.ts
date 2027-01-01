// DB 5종의 seed.ts 가 함께 쓰는 것. Node 와 Docker CLI 만 쓴다.
import { spawnSync, type StdioOptions } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { setTimeout as sleep } from 'node:timers/promises';
import { inflateRawSync } from 'node:zlib';

export const PROJECT_DIR = path.resolve(import.meta.dirname, '..');
const DOWNLOAD_DIR = path.join(os.tmpdir(), 'create-database-chat-seed');
const READY_TIMEOUT_MS = 5 * 60_000;
const READY_INTERVAL_MS = 3_000;
const MEGABYTE = 1024 * 1024;

function runDocker(args: string[], stdio: StdioOptions, input?: string | Buffer): string {
  const result = spawnSync('docker', args, { stdio, input, encoding: 'utf8' });
  if (result.error && 'code' in result.error && result.error.code === 'ENOENT') {
    throw new Error('docker 명령을 찾지 못했습니다. Docker Desktop 을 설치하고 켠 뒤 다시 실행하세요.');
  }
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`docker ${args[0]} 가 실패했습니다. 위의 오류를 확인하세요.`);
  return result.stdout ?? '';
}

/** 출력을 그대로 보인다. */
export function docker(...args: string[]): void {
  runDocker(args, ['ignore', 'inherit', 'inherit']);
}

/** 출력을 보이지 않고 돌려준다. */
export function dockerOutput(args: string[], input?: string): string {
  return runDocker(args, [input === undefined ? 'ignore' : 'pipe', 'pipe', 'inherit'], input);
}

/** 표준 입력으로 준다. 비밀번호가 든 SQL 은 명령줄에 넣지 않고 이것으로 넘긴다. */
export function dockerInput(args: string[], input: string | Buffer): void {
  runDocker(args, ['pipe', 'inherit', 'inherit'], input);
}

function requireRunning(container: string): void {
  if (dockerOutput(['ps', '--format', '{{.Names}}']).split(/\r?\n/).includes(container)) return;
  throw new Error(`컨테이너 '${container}' 가 실행 중이지 않습니다.
   먼저 'docker compose -f docker/docker-compose.yml up -d' 를 실행하세요.`);
}

/** 컨테이너 안에서 probe 가 성공할 때까지 기다린다. */
export async function waitUntilReady(container: string, probe: string[]): Promise<void> {
  console.log('⏳ DB 준비 대기 중... (최대 5분)');
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (spawnSync('docker', ['exec', container, ...probe], { stdio: 'ignore' }).status !== 0) {
    if (Date.now() > deadline) throw new Error(`DB 가 준비되지 않았습니다. 'docker logs ${container}' 를 확인하세요.`);
    await sleep(READY_INTERVAL_MS);
  }
  console.log('✔  DB 연결 확인');
}

/** 지나가는 양을 세어 10% 마다 알린다. */
function progress(total: number): Transform {
  let received = 0;
  let shown = 0;
  return new Transform({
    transform(chunk: Buffer, _encoding, done) {
      received += chunk.length;
      const percent = Math.floor((received / total) * 10) * 10;
      if (percent > shown) console.log(`   ${shown = percent}%`);
      done(null, chunk);
    },
  });
}

async function save(url: string, file: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(String(response.status));
  const total = Number(response.headers.get('content-length'));
  console.log(`⬇  ${path.basename(url)} 내려받는 중...${total > MEGABYTE ? ` (${Math.round(total / MEGABYTE)}MB)` : ''}`);
  const body = response.body as ReadableStream<Uint8Array>;
  await (total > MEGABYTE
    ? pipeline(body, progress(total), createWriteStream(file))
    : pipeline(body, createWriteStream(file)));
}

/** 임시 폴더에 받아 두고 다음에 다시 쓴다. 받다 만 파일은 남기지 않는다. */
export async function download(url: string): Promise<string> {
  const file = path.join(DOWNLOAD_DIR, path.basename(url));
  if (existsSync(file)) {
    console.log(`✔  받아 둔 파일 사용: ${file}`);
    return file;
  }
  mkdirSync(DOWNLOAD_DIR, { recursive: true });
  const partial = `${file}.${process.pid}`;
  try {
    await save(url, partial);
    renameSync(partial, file);
  } catch (error) {
    // fetch 의 오류는 이유가 cause 에 있다. 연결이 거부되면 cause 의 message 가 비고 code 만 있다
    const { message, cause } = error as Error & { cause?: NodeJS.ErrnoException };
    throw new Error(`내려받지 못했습니다: ${url} (${cause?.message || cause?.code || message})`);
  } finally {
    rmSync(partial, { force: true });
  }
  return file;
}

function readZipEntry(zip: Buffer, header: number): Buffer {
  const local = zip.readUInt32LE(header + 42);
  const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
  const data = zip.subarray(start, start + zip.readUInt32LE(header + 20));
  return zip.readUInt16LE(header + 10) === 0 ? data : inflateRawSync(data);
}

/** zip 에서 파일 하나를 꺼낸다. 파일 끝의 목록(central directory)에서 이름을 찾는다. */
export function unzip(file: string, name: string): Buffer {
  const zip = readFileSync(file);
  const end = zip.lastIndexOf('PK\x05\x06');
  let header = end < 0 ? 0 : zip.readUInt32LE(end + 16);
  for (let left = end < 0 ? 0 : zip.readUInt16LE(end + 10); left > 0; left -= 1) {
    const nameLength = zip.readUInt16LE(header + 28);
    if (zip.toString('utf8', header + 46, header + 46 + nameLength) === name) return readZipEntry(zip, header);
    header += 46 + nameLength + zip.readUInt16LE(header + 30) + zip.readUInt16LE(header + 32);
  }
  throw new Error(`${file} 에서 ${name} 을 찾지 못했습니다. 이 파일을 지우고 다시 실행하세요.`);
}

/** passwordFile 이 있으면 비밀번호 대신 그것이 든 파일을 알린다. */
function printMissingEnv(values: Record<string, string>, passwordFile?: string): void {
  console.log('⚠  .env 가 없습니다. .env.example 을 복사한 뒤 이 값을 넣으세요.');
  for (const [key, value] of Object.entries(values)) {
    console.log(`   ${key}=${passwordFile && key === 'DB_USER_PASSWORD' ? `(${passwordFile} 에 있는 값)` : value}`);
  }
}

/** .env 에 있는 항목의 값만 바꾼다. 줄 끝(CRLF)과 나머지 줄은 그대로 둔다. */
export function updateEnv(values: Record<string, string>, passwordFile?: string): void {
  const file = path.join(PROJECT_DIR, '.env');
  if (!existsSync(file)) {
    printMissingEnv(values, passwordFile);
    return;
  }
  const updated = Object.entries(values).reduce(
    (text, [key, value]) => text.replace(new RegExp(`^${key}=[^\\r\\n]*`, 'm'), () => `${key}=${value}`),
    readFileSync(file, 'utf8'),
  );
  writeFileSync(file, updated);
  console.log(`✔  .env 업데이트 완료 (${Object.keys(values).join(', ')})`);
}

export function printTables(output: string): void {
  console.log('\n💡 생성된 목록:');
  for (const name of output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)) console.log(`  •  ${name}`);
}

/** 컨테이너가 떠 있는지 보고 seed 를 돌린다. 실패하면 이유를 알리고 코드 1 로 끝난다. */
export async function runSeed(title: string, container: string, seed: () => Promise<void>): Promise<void> {
  console.log(`▶  ${title} 샘플 데이터 마이그레이션 시작\n   컨테이너: ${container}\n`);
  try {
    requireRunning(container);
    await seed();
    console.log('\n✔  마이그레이션 완료!');
  } catch (error) {
    console.error(`\n✗  ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
