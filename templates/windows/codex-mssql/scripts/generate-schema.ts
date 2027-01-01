#!/usr/bin/env tsx
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { spawnSync } from 'child_process';
import { writeDetailsWithCodex, writeFilesWithCodex } from './run-codex.js';
import { fillMissingNames } from './fill-index.js';
import { restoreSchemaNames } from './restore-schema-names.js';

const DB_DISPLAY_NAME = 'MSSQL';
const DB_ENV_KEY = 'DB_DATABASE';
const DEFAULT_MODEL = 'gpt-5.6-luna';
const ENTITY_DIR = 'tables';
const INDEX_FILE = 'index.md';
const MAPPING_FILE = 'table-mapping.md';
const TAG = '[TABLE]';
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
    const m = line.match(new RegExp(`^\\s*${DB_ENV_KEY}\\s*=(.*)\$`));
    if (m) return m[1].replace(/\s/g, '');
  }
  return '';
}

const CODEX_CHILD_ENV: NodeJS.ProcessEnv = (() => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of ['DB_HOST', 'DB_PORT', DB_ENV_KEY, 'DB_USER_NAME', 'DB_USER_PASSWORD']) delete env[key];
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

// nameOf 는 이름 안의 공백도 뺀다. 목록에는 DB 의 이름 그대로 적는다
function dbNameOf(block: string[]): string {
  return block[0].slice(TAG.length).split('|')[0].trim();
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
  return `아래는 ${DB_DISPLAY_NAME} 데이터베이스 \`${dbName}\`의 테이블 정보 일부입니다:

\`\`\`
${batchSchema}
\`\`\`

위 테이블 각각에 대해 \`${ENTITY_DIR}/<테이블명>.md\` 파일을 작성하세요.

## <테이블명>.md 형식
\`\`\`markdown
# <테이블명>

> **database**: \`${dbName}\` | **건수**: N건

## 컬럼 목록

| 컬럼명 | 타입 | 설명 |
|--------|------|------|
| \`id\`  | int  | 고유 식별자 |
| \`<컬럼명>\` | <타입> | 한글 설명 |

## 관련 테이블

- 관련 참조 관계 서술
\`\`\`

## 작성 지침
- 각 컬럼의 한글 설명은 이름과 타입을 참고해 자연스럽게 작성하세요`;
}

function buildFinalPrompt(dbName: string, fullSchema: string): string {
  return `아래는 ${DB_DISPLAY_NAME} 데이터베이스 \`${dbName}\`의 전체 테이블 정보입니다:

\`\`\`
${fullSchema}
\`\`\`

이 정보를 바탕으로 \`${INDEX_FILE}\` 와 \`${MAPPING_FILE}\` 두 파일을 작성하세요.

## ${INDEX_FILE} 형식
\`\`\`markdown
# DB 테이블 인덱스
> **database**: \`${dbName}\` — N개 테이블 / M건
> 최종 업데이트: YYYY-MM-DD

## 테이블 목록
### 카테고리명
| 테이블명 | 한글 설명 |
|---------|---------|
| \`테이블명\` | 설명 (N건) |
\`\`\`

## ${MAPPING_FILE} 형식
\`\`\`markdown
# 테이블 자연어 매핑 정의서

> **database**: \`${dbName}\`

## 카테고리명
| 테이블명 | 자연어 키워드 | 주요 컬럼 | 설명 |
|---------|-------------|---------|------|
| \`테이블명\` | 키워드1, 키워드2 | \`col1\`, \`col2\` | 설명 (N건) |
\`\`\`

## 작성 지침
- 테이블을 도메인별로 카테고리화하세요
- 한국어 키워드는 자연어 채팅 검색에 적합하게 작성하세요
- 건수 기준 내림차순으로 정렬하세요`;
}

/** 배치를 돌며 모으는 진행 상황이라 바꿔 가며 쓴다 */
interface Progress { done: number; total: number; missing: string[]; unreadAnswer?: string }

async function runBatch(model: string, dbName: string, batch: string[][], progress: Progress): Promise<void> {
  const fileOf = (name: string): string => `${ENTITY_DIR}/${name}.md`;
  const promptFor = (files: string[]): string => {
    const wanted = batch.filter((block) => files.includes(fileOf(nameOf(block))));
    return buildBatchPrompt(dbName, wanted.map((b) => b.join('\n')).join('\n'));
  };
  const names = batch.map(nameOf);
  const { written, unread, answer } = await writeDetailsWithCodex(model, promptFor, names.map(fileOf), CODEX_CHILD_ENV);
  if (unread.length > 0) progress.unreadAnswer = answer;
  for (const name of names) {
    if (!written.includes(fileOf(name))) {
      progress.missing.push(name);
      continue;
    }
    progress.done += 1;
    console.log(`      [${progress.done}/${progress.total}] ${name} 완료`);
  }
}

// 만들지 못한 상세 파일의 이름과 다시 만드는 방법을 알린다
function reportMissing(missing: string[]): void {
  if (missing.length === 0) return;
  console.log(`\n  ⚠  파일이 생성되지 않은 테이블 ${missing.length}개: ${missing.join(', ')}`);
  console.log('     npm.cmd run schema (또는 schema.bat) 를 다시 실행해 "3) 부분 업데이트 — 직접 지정한 테이블만" 에 위 이름을 넣으세요.');
}

// 상세 파일을 하나도 만들지 못했으면 이유를 알리고 끝낸다. unreadAnswer 는 읽지 못한 답이고, 없으면 읽었지만 저장하지 못한 것이다
function exitIfNothingMade(progress: Progress): void {
  if (progress.done > 0 || progress.missing.length === 0) return;
  const reason = progress.unreadAnswer === undefined
    ? '저장하지 못한 이유는 위에 있습니다.'
    : `LLM 의 답에서 읽을 수 없었습니다. 마지막 답: ${progress.unreadAnswer.trim().slice(0, 500) || '(빈 답)'}`;
  console.log(`  ✖ 상세 파일을 하나도 만들지 못했습니다. ${reason}`);
  reportMissing(progress.missing);
  process.exit(1);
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
  console.log(`  선택된 모델: ${model}\n`);

  console.log('업데이트 범위를 선택하세요:');
  console.log(`  1) 전체 업데이트 — 모든 테이블 재생성 + ${INDEX_FILE}/${MAPPING_FILE} 갱신`);
  console.log(`  2) 부분 업데이트 — ${ENTITY_DIR}/ 폴더에 아직 .md 없는 테이블만`);
  console.log('  3) 부분 업데이트 — 직접 지정한 테이블만');
  const modeChoice = (await ask('선택 [1-3, default=1]: ')).trim() || '1';

  let mode: 'full' | 'partial-missing' | 'partial-custom';
  let customNames = new Set<string>();
  switch (modeChoice) {
    case '1': mode = 'full'; break;
    case '2': mode = 'partial-missing'; break;
    case '3': {
      mode = 'partial-custom';
      const input = await ask('테이블명 입력 (공백 또는 쉼표 구분): ');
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
  const fullSchema = extract.stdout.replace(/\r\n/g, '\n');
  let blocks = splitBlocks(fullSchema);
  console.log(`      테이블 ${blocks.length}개 추출 완료`);

  if (mode !== 'full') {
    blocks = blocks.filter((b) => mode === 'partial-missing'
      ? !fs.existsSync(path.join(ENTITY_DIR, `${nameOf(b)}.md`))
      : customNames.has(nameOf(b)));
    console.log(`      필터링 후 대상 ${blocks.length}개 (${mode})`);
    if (blocks.length === 0) { console.log('      대상 테이블이 없습니다. 종료.'); process.exit(0); }
  }
  console.log('');

  fs.mkdirSync(ENTITY_DIR, { recursive: true });

  const batches: string[][][] = [];
  for (let i = 0; i < blocks.length; i += BATCH_SIZE) batches.push(blocks.slice(i, i + BATCH_SIZE));
  console.log(`[2/3] 배치 분할: 전체 ${batches.length}개 (배치당 최대 ${BATCH_SIZE}개)\n`);

  console.log(`[3/3] LLM 호출 시작 (모델: ${model})`);
  const progress: Progress = { done: 0, total: blocks.length, missing: [] };

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(`  ── 배치 ${i + 1}/${batches.length} (${batch.length}개 테이블) ──`);
    try {
      await runBatch(model, dbName, batch, progress);
    } catch (err) {
      console.log(`\n배치 ${i + 1} 오류: ${(err as Error).message}`);
      if (progress.missing.length > 0) console.log(`\n  ⚠  앞 배치에서 생성되지 않은 테이블 ${progress.missing.length}개: ${progress.missing.join(', ')}. 배치 ${i + 1}부터는 끝내지 못했으니 오류를 해결하고 npm.cmd run schema 를 같은 범위로 다시 실행하세요.`);
      process.exit(1);
    }
  }
  console.log('');
  exitIfNothingMade(progress);

  if (mode !== 'full') {
    console.log(`  ✔ ${ENTITY_DIR}/ 부분 갱신 완료 (${progress.done}개)`);
    console.log(`  ℹ  부분 업데이트 모드 — ${INDEX_FILE} · ${MAPPING_FILE} 는 건드리지 않았습니다.`);
    reportMissing(progress.missing);
    return;
  }

  console.log(`  ── 최종 단계: ${INDEX_FILE} · ${MAPPING_FILE} 생성 ──`);
  const finalFiles = [INDEX_FILE, MAPPING_FILE];
  let updated: string[];
  try {
    updated = await writeFilesWithCodex(model, buildFinalPrompt(dbName, fullSchema), finalFiles, CODEX_CHILD_ENV);
  } catch (err) {
    console.log(`\n최종 단계 오류: ${(err as Error).message}`);
    reportMissing(progress.missing);
    process.exit(1);
  }

  console.log('');
  for (const file of finalFiles) {
    if (updated.includes(file)) {
      restoreSchemaNames(file, blocks.map(dbNameOf));
      fillMissingNames(file, blocks.map(nameOf));
      console.log(`  ✔ ${file} 생성 완료`);
    } else console.log(`  ⚠  ${file} 가 갱신되지 않았습니다. schema.bat 를 다시 실행하세요.`);
  }
  console.log(`  ✔ ${ENTITY_DIR}/ 생성 완료 (${progress.done}개)`);
  reportMissing(progress.missing);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
