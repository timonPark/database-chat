#!/usr/bin/env tsx
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { spawnSync } from 'child_process';
import { ENTITY_DIR, withoutDetail } from './detail-files.js';
import { writeFilesWithCodex } from './run-codex.js';

const DEFAULT_MODEL = 'gpt-5.6-luna';
const TAG = '[COLLECTION]';
const BATCH_SIZE = 10;

const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor < 18) {
  console.log(`⚠  Node.js 18+ 필요 (현재: ${process.version})`);
  process.exit(1);
}

function readDbName(): string {
  if (!fs.existsSync('.env')) return '';
  for (const line of fs.readFileSync('.env', 'utf-8').split(/\r?\n/)) {
    if (line.startsWith('#')) continue;
    const m = line.match(/^\s*DB_DATABASE\s*=(.*)$/);
    if (m) return m[1].replace(/\s/g, '');
  }
  return '';
}

const CODEX_CHILD_ENV: NodeJS.ProcessEnv = (() => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_DATABASE', 'DB_USER_NAME', 'DB_USER_PASSWORD']) delete env[key];
  return env;
})();

function runTsx(script: string, capture: boolean) {
  return spawnSync(`npx --no-install tsx ${script}`, {
    shell: true,
    encoding: 'utf-8',
    stdio: ['inherit', capture ? 'pipe' : 'inherit', 'inherit'],
    maxBuffer: 256 * 1024 * 1024,
  });
}

function splitBlocks(schema: string): string[][] {
  const blocks: string[][] = [];
  let current: string[] = [];
  for (const line of schema.split('\n')) {
    if (line.startsWith(TAG)) {
      if (current.length) blocks.push(current);
      current = [line];
    } else if (current.length) {
      current.push(line);
    }
  }
  if (current.length) blocks.push(current);
  return blocks;
}

function nameOf(block: string[]): string {
  return block[0].slice(TAG.length).split('|')[0].replace(/ /g, '');
}

function fetchModelsFromCache(): string[] {
  try {
    const cachePath = path.join(process.env.USERPROFILE ?? process.env.HOME ?? '', '.codex', 'models_cache.json');
    if (!fs.existsSync(cachePath)) return [];
    const data = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
    return (data.models ?? []).map((m: { slug?: string }) => m.slug).filter(Boolean) as string[];
  } catch { return []; }
}

function buildBatchPrompt(dbName: string, batchSchema: string): string {
  return `아래는 MongoDB 데이터베이스 \`${dbName}\`의 컬렉션 정보 일부입니다:

\`\`\`
${batchSchema}
\`\`\`

위 컬렉션 각각에 대해 \`${ENTITY_DIR}/<컬렉션명>.md\` 파일을 작성하세요.

## <컬렉션명>.md 형식
\`\`\`markdown
# <컬렉션명>

> **database**: \`${dbName}\` | **건수**: N건

## 필드 목록

| 필드명 | 타입 | 설명 |
|--------|------|------|
| \`_id\` | ObjectId | 고유 식별자 |
| \`<필드명>\` | <타입> | 한글 설명 |

## 관련 컬렉션

- 관련 참조 관계 서술
\`\`\`

## 작성 지침
- 각 필드의 한글 설명은 이름과 타입을 참고해 자연스럽게 작성하세요`;
}

// DB 에서 지운 컬렉션의 상세 파일을 지운다. DB 의 컬렉션을 읽지 못했거나 만들지 못한 상세 파일이 있으면 남긴다.
function removeDropped(names: string[]): void {
  if (names.length === 0) return;
  const missing = withoutDetail(names);
  if (missing.length > 0) {
    console.log(`  ⚠ DB 에서 지운 컬렉션이 있어도 남겨 둡니다. 만들지 못한 상세 파일: ${missing.join(', ')}`);
  } else if (runTsx('scripts/remove-dropped.ts', false).status !== 0) {
    console.log('  ⚠ DB 에서 지운 컬렉션을 정리하지 못했습니다. 위의 오류를 보고 전체 업데이트를 다시 실행하세요.');
  }
}

async function main(): Promise<void> {
  const dbName = readDbName();
  const rl = readline.createInterface({ input: process.stdin });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (question: string): Promise<string> => {
    process.stdout.write(question);
    const next = await lines.next();
    return next.done ? '' : next.value;
  };

  let models = fetchModelsFromCache();
  // 기본 모델을 항상 1번에 두어 Enter(default=1) 가 (default) 표시된 모델을 고르게 한다 (#177).
  models = [DEFAULT_MODEL, ...models.filter((m) => m !== DEFAULT_MODEL)];
  console.log('사용할 AI 모델을 선택하세요:');
  models.forEach((m, i) => console.log(`  ${i + 1}) ${m}${m === DEFAULT_MODEL ? ' (default)' : ''}`));
  const max = models.length + 1;
  console.log(`  ${max}) 직접 입력`);

  const modelChoice = (await ask(`선택 [1-${max}, default=1]: `)).trim() || '1';
  const modelIdx = Number(modelChoice);
  if (!/^\d+$/.test(modelChoice) || modelIdx < 1 || modelIdx > max) {
    console.log(`잘못된 선택: ${modelChoice}`); process.exit(1);
  }
  let model: string;
  if (modelIdx === max) {
    model = (await ask('모델명: ')).trim();
    if (!model) { console.log('모델명이 비어있습니다. 종료.'); process.exit(1); }
  } else {
    model = models[modelIdx - 1];
  }
  CODEX_CHILD_ENV.CODEX_MODEL = model;
  // generate-index.ts 도 같은 모델을 쓰도록 runTsx 가 상속하는 환경에도 설정한다.
  process.env.CODEX_MODEL = model;
  console.log(`  선택된 모델: ${model}\n`);

  console.log('업데이트 범위를 선택하세요:');
  console.log('  1) 전체 업데이트 — 모든 컬렉션 재생성 + DB 에 없는 컬렉션의 .md 삭제 + index.md/collection-mapping.md 갱신');
  console.log('  2) 부분 업데이트 — collections/ 폴더에 아직 .md 없는 컬렉션만');
  console.log('  3) 부분 업데이트 — 직접 지정한 컬렉션만');
  const modeChoice = (await ask('선택 [1-3, default=1]: ')).trim() || '1';

  let mode: 'full' | 'partial-missing' | 'partial-custom';
  let customNames = new Set<string>();
  switch (modeChoice) {
    case '1': mode = 'full'; break;
    case '2': mode = 'partial-missing'; break;
    case '3': {
      mode = 'partial-custom';
      const input = await ask('컬렉션명 입력 (공백 또는 쉼표 구분): ');
      customNames = new Set(input.split(/[\s,]+/).filter(Boolean));
      if (customNames.size === 0) { console.log('입력이 비어있습니다. 종료.'); process.exit(1); }
      break;
    }
    default: console.log(`잘못된 선택: ${modeChoice}`); process.exit(1);
  }
  rl.close();
  console.log(`  선택된 모드: ${mode}\n`);

  console.log('[1/3] DB 스키마 추출 중...');
  const extract = runTsx('scripts/extract-schema.ts', true);
  if (extract.status !== 0) process.exit(extract.status ?? 1);
  let blocks = splitBlocks(extract.stdout.replace(/\r\n/g, '\n'));
  console.log(`      컬렉션 ${blocks.length}개 추출 완료`);

  if (mode !== 'full') {
    blocks = blocks.filter((b) => mode === 'partial-missing'
      ? !fs.existsSync(path.join(ENTITY_DIR, `${nameOf(b)}.md`))
      : customNames.has(nameOf(b)));
    console.log(`      필터링 후 대상 ${blocks.length}개 (${mode})`);
    if (blocks.length === 0) { console.log('      대상 컬렉션이 없습니다. 종료.'); process.exit(0); }
  }
  console.log('');

  fs.mkdirSync(ENTITY_DIR, { recursive: true });
  let regenCount = 0;
  for (const b of blocks) {
    const file = path.join(ENTITY_DIR, `${nameOf(b)}.md`);
    if (fs.existsSync(file)) { fs.rmSync(file); regenCount += 1; }
  }
  console.log(`      기존 .md 재생성 대상 ${regenCount}개 삭제`);

  const batches: string[][][] = [];
  for (let i = 0; i < blocks.length; i += BATCH_SIZE) batches.push(blocks.slice(i, i + BATCH_SIZE));
  console.log(`[2/3] 배치 분할: 전체 ${batches.length}개 (배치당 최대 ${BATCH_SIZE}개)\n`);

  console.log(`[3/3] LLM 호출 시작 (모델: ${model})`);
  let done = 0;
  const total = blocks.length;
  const missing: string[] = [];

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const names = batch.map(nameOf);
    console.log(`  ── 배치 ${i + 1}/${batches.length} (${batch.length}개 컬렉션) ──`);

    const prompt = buildBatchPrompt(dbName, batch.map((b) => b.join('\n')).join('\n'));
    const fileOf = (name: string): string => `${ENTITY_DIR}/${name}.md`;
    let written: string[];
    try {
      written = await writeFilesWithCodex(model, prompt, names.map(fileOf), CODEX_CHILD_ENV);
    } catch (err) {
      console.log(`\n배치 ${i + 1} 오류: ${(err as Error).message}`);
      process.exit(1);
    }
    for (const name of names) {
      if (!written.includes(fileOf(name))) {
        missing.push(name);
        continue;
      }
      done += 1;
      console.log(`      [${done}/${total}] ${name} 완료`);
    }
  }
  console.log('');

  if (missing.length > 0) {
    console.log(`  ⚠  파일이 생성되지 않은 컬렉션 ${missing.length}개: ${missing.join(', ')}`);
    console.log('     schema.bat 를 다시 실행해 "2) 부분 업데이트 — .md 없는 컬렉션만" 으로 재시도하세요.\n');
  }

  if (mode !== 'full') {
    console.log(`  ✔ collections/ 부분 갱신 완료 (${done}개)`);
  } else {
    removeDropped(blocks.map(nameOf));
    console.log('  ── 최종 단계: index.md · collection-mapping.md 생성 ──');
  }

  runTsx('scripts/generate-index.ts', false);

  if (mode === 'full') {
    console.log('');
    if (fs.existsSync('index.md')) console.log('  ✔ index.md 생성 완료');
    if (fs.existsSync('collection-mapping.md')) console.log('  ✔ collection-mapping.md 생성 완료');
    if (fs.existsSync(ENTITY_DIR)) console.log(`  ✔ collections/ 생성 완료 (${done}개)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
