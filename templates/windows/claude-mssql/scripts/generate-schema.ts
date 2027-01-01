#!/usr/bin/env tsx
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { spawnSync } from 'child_process';
import { writeDetailsWithClaude, writeFilesWithClaude } from './run-claude.js';
import { fillMissingNames } from './fill-index.js';
import { restoreSchemaNames } from './restore-schema-names.js';

const DB_DISPLAY_NAME = 'MSSQL';
const DB_ENV_KEY = 'DB_DATABASE';
const DEFAULT_MODEL = 'claude-haiku-4-5-20251001';
const DOCS_URL = 'https://docs.anthropic.com/en/docs/about-claude/models';
const ENTITY_DIR = 'tables';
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

const CLAUDE_CHILD_ENV: NodeJS.ProcessEnv = (() => {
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

async function fetchModels(): Promise<string[]> {
  console.log('  (Anthropic docs 에서 모델 목록 조회 중...)');
  let models: string[] = [];
  try {
    const res = await fetch(DOCS_URL, { signal: AbortSignal.timeout(5000) });
    const html = await res.text();
    const current = html.split('Legacy models')[0];
    const found = new Set<string>();
    for (const m of current.matchAll(/(Haiku|Sonnet|Opus) (\d+\.\d+)/g)) {
      found.add(`claude-${m[1].toLowerCase()}-${m[2].replace('.', '-')}`);
    }
    models = [...found].sort().reverse();
  } catch { /* 조회 실패 → alias fallback */ }
  if (models.length === 0) models = ['haiku', 'sonnet', 'opus'];
  // 기본 모델을 항상 1번에 두어 Enter(default=1) 가 (default) 표시된 모델을 고르게 한다 (#177).
  models = [DEFAULT_MODEL, ...models.filter((m) => m !== DEFAULT_MODEL)];
  return models;
}

function buildBatchPrompt(dbName: string, batchSchema: string, names: string[]): string {
  return `아래는 ${DB_DISPLAY_NAME} 데이터베이스 \`${dbName}\`의 테이블 정보 일부입니다:

\`\`\`
${batchSchema}
\`\`\`

위 테이블들 각각에 대해 \`${ENTITY_DIR}/<이름>.md\` 파일을 작성하세요.
index.md 와 ${MAPPING_FILE} 는 생성하지 마세요 (이후 별도 단계에서 처리합니다).

## 작성할 파일 (경로 그대로 — 스키마 접두사 등 이름을 줄이거나 바꾸지 마세요)

${names.map((n) => `- ${ENTITY_DIR}/${n}.md`).join('\n')}

## ${ENTITY_DIR}/<이름>.md 형식

\`\`\`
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
- 각 컬럼의 한글 설명은 이름과 타입을 참고해 자연스럽게 작성하세요
`;
}

function buildFinalPrompt(dbName: string, fullSchema: string): string {
  return `아래는 ${DB_DISPLAY_NAME} 데이터베이스 \`${dbName}\`의 전체 테이블 정보입니다:

\`\`\`
${fullSchema}
\`\`\`

${ENTITY_DIR}/ 디렉토리에는 이미 각 테이블별 상세 .md 파일이 생성돼있습니다.
지금은 아래 2개 파일만 작성하세요.

1. \`index.md\` — 전체 테이블 인덱스
2. \`${MAPPING_FILE}\` — 자연어 키워드 매핑

## index.md 형식
\`\`\`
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
\`\`\`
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
- 건수 기준 내림차순으로 정렬하세요
`;
}

/** 배치를 돌며 모으는 진행 상황이라 바꿔 가며 쓴다 */
interface Progress { done: number; total: number; missing: string[]; unreadAnswer?: string }

async function runBatch(model: string, dbName: string, batch: string[][], progress: Progress): Promise<void> {
  const fileOf = (name: string): string => `${ENTITY_DIR}/${name}.md`;
  const promptFor = (files: string[]): string => {
    const wanted = batch.filter((block) => files.includes(fileOf(nameOf(block))));
    return buildBatchPrompt(dbName, wanted.map((b) => b.join('\n')).join('\n'), wanted.map(nameOf));
  };
  const names = batch.map(nameOf);
  const { written, unread, answer } = await writeDetailsWithClaude(model, promptFor, names.map(fileOf), CLAUDE_CHILD_ENV);
  if (unread.length > 0) progress.unreadAnswer = answer;
  for (const name of names.filter((n) => written.includes(fileOf(n)))) {
    progress.done += 1;
    console.log(`      [${progress.done}/${progress.total}] ${name} 완료`);
  }
  for (const name of names) {
    if (written.includes(fileOf(name))) continue;
    progress.missing.push(name);
    console.log(`      ⚠ ${fileOf(name)} 가 생성되지 않았습니다`);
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

  const models = await fetchModels();
  console.log('사용할 AI 모델을 선택하세요:');
  models.forEach((m, i) => console.log(`  ${i + 1}) ${m}${m === DEFAULT_MODEL ? ' (default)' : ''}`));
  const max = models.length + 1;
  console.log(`  ${max}) 직접 입력`);

  const modelChoice = (await ask(`선택 [1-${max}, default=1]: `)).trim() || '1';
  const modelIdx = Number(modelChoice);
  if (!/^\d+$/.test(modelChoice) || modelIdx < 1 || modelIdx > max) {
    console.log(`잘못된 선택: ${modelChoice}`);
    process.exit(1);
  }
  let model: string;
  if (modelIdx === max) {
    model = (await ask('모델명: ')).trim();
    if (!model) { console.log('모델명이 비어있습니다. 종료.'); process.exit(1); }
  } else {
    model = models[modelIdx - 1];
  }
  process.env.CLAUDE_MODEL = model;
  CLAUDE_CHILD_ENV.CLAUDE_MODEL = model;
  console.log(`  선택된 모델: ${model}\n`);

  console.log('업데이트 범위를 선택하세요:');
  console.log('  1) 전체 업데이트 — 모든 테이블 재생성 + index.md/table-mapping.md 갱신');
  console.log('  2) 부분 업데이트 — tables/ 폴더에 아직 .md 없는 테이블만');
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
    default:
      console.log(`잘못된 선택: ${modeChoice}`);
      process.exit(1);
  }
  rl.close();
  console.log(`  선택된 모드: ${mode}\n`);

  console.log('[1/3] DB 스키마 추출 중...');
  const extract = runTsx('scripts/extract-schema.ts', true);
  if (extract.status !== 0) process.exit(extract.status ?? 1);
  let blocks = splitBlocks(extract.stdout.replace(/\r\n/g, '\n'));
  const fullSchema = extract.stdout.replace(/\r\n/g, '\n');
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
      console.log(`\n배치 ${i + 1} 오류:`);
      console.log((err as Error).message);
      if (progress.missing.length > 0) console.log(`\n  ⚠  앞 배치에서 생성되지 않은 테이블 ${progress.missing.length}개: ${progress.missing.join(', ')}. 배치 ${i + 1}부터는 끝내지 못했으니 오류를 해결하고 npm.cmd run schema 를 같은 범위로 다시 실행하세요.`);
      process.exit(1);
    }
  }
  console.log('');
  exitIfNothingMade(progress);

  if (mode !== 'full') {
    console.log(`  ✔ ${ENTITY_DIR}/ 부분 갱신 완료 (${progress.done}개)`);
    console.log('  ℹ  부분 업데이트 모드 — index.md · table-mapping.md 는 건드리지 않았습니다.');
    reportMissing(progress.missing);
    return;
  }

  console.log('  ── 최종 단계: index.md · table-mapping.md 생성 ──');
  fs.rmSync('index.md', { force: true });
  fs.rmSync(MAPPING_FILE, { force: true });
  // 답에 파일이 빠질 수 있다 → 확인 후 1회 재시도
  const finalOk = () => ['index.md', MAPPING_FILE].every((f) => fs.existsSync(f) && fs.statSync(f).size > 0);
  let finalAnswer = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      ({ answer: finalAnswer } = await writeFilesWithClaude(model, buildFinalPrompt(dbName, fullSchema), ['index.md', MAPPING_FILE], CLAUDE_CHILD_ENV));
    } catch (err) {
      console.log('\n최종 단계 오류:');
      console.log((err as Error).message);
      reportMissing(progress.missing);
      process.exit(1);
    }
    if (finalOk()) break;
    if (attempt === 1) console.log(`  ⚠ index.md · ${MAPPING_FILE} 가 생성되지 않아 1회 재시도합니다`);
  }
  if (!finalOk()) {
    console.log(`\n최종 단계 오류: index.md · ${MAPPING_FILE} 가 생성되지 않았습니다. Claude 응답:`);
    console.log(finalAnswer);
    reportMissing(progress.missing);
    process.exit(1);
  }

  console.log('');
  for (const file of ['index.md', MAPPING_FILE]) {
    restoreSchemaNames(file, blocks.map(dbNameOf));
    fillMissingNames(file, blocks.map(nameOf));
  }
  if (fs.existsSync('index.md')) console.log('  ✔ index.md 생성 완료');
  if (fs.existsSync(MAPPING_FILE)) console.log(`  ✔ ${MAPPING_FILE} 생성 완료`);
  if (fs.existsSync(ENTITY_DIR)) console.log(`  ✔ ${ENTITY_DIR}/ 생성 완료 (${progress.done}개)`);
  reportMissing(progress.missing);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
