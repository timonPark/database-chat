#!/usr/bin/env tsx
/**
 * 스키마 인덱스 생성 (npm run schema) — Windows 용.
 *
 * mac template 의 scripts/generate-schema.sh 와 동일한 흐름을 Node 로 옮긴 것.
 * Why: Windows 에서 `bash` 는 WSL 런처(System32\bash.exe)로 잡히기 쉽고,
 *      python3 도 대개 Microsoft Store stub 이라 .sh 를 그대로 실행할 수 없다.
 *
 * 1) AI 모델 선택 · 업데이트 범위 선택 (대화형)
 * 2) scripts/extract-schema.ts 로 DB 스키마 추출 (자격증명은 이 프로세스·LLM 에 노출되지 않음)
 * 3) 10개 배치로 나눠 Claude CLI 의 답을 이 스크립트가 collections/<이름>.md 로 저장
 * 4) 전체 업데이트면 scripts/remove-dropped.ts 로 DB 에서 지운 컬렉션의 .md 삭제
 * 5) scripts/generate-index.ts 로 index.md · collection-mapping.md 생성
 */
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { spawnSync } from 'child_process';
import { ENTITY_DIR } from './detail-files.js';
import { writeDetailsWithClaude } from './run-claude.js';

const DEFAULT_MODEL = 'claude-haiku-4-5-20251001';
const DOCS_URL = 'https://docs.anthropic.com/en/docs/about-claude/models';
const TAG = '[COLLECTION]';
const BATCH_SIZE = 10;

const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor < 18) {
  console.log(`⚠  Node.js 18+ 필요 (현재: ${process.version})`);
  process.exit(1);
}

// .env 에서 DB_DATABASE 만 읽는다. dotenv 로 전체를 로드하면 자격증명이
// Claude 자식 프로세스 env 로 상속되므로 사용하지 않는다.
function readDbName(): string {
  if (!fs.existsSync('.env')) return '';
  for (const line of fs.readFileSync('.env', 'utf-8').split(/\r?\n/)) {
    if (line.startsWith('#')) continue;
    const m = line.match(/^\s*DB_DATABASE\s*=(.*)$/);
    if (m) return m[1].replace(/\s/g, '');
  }
  return '';
}

// Claude 자식 프로세스에 상속시키지 않을 민감 키 (server.ts 와 동일)
const CLAUDE_CHILD_ENV: NodeJS.ProcessEnv = (() => {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_DATABASE', 'DB_USER_NAME', 'DB_USER_PASSWORD']) delete env[key];
  return env;
})();

// `npx --no-install tsx <script>` 실행. Windows 의 npx 는 .cmd 라 shell 경유 (인자 없는 고정 문자열만 사용).
function runTsx(script: string, capture: boolean) {
  return spawnSync(`npx --no-install tsx ${script}`, {
    shell: true,
    encoding: 'utf-8',
    stdio: ['inherit', capture ? 'pipe' : 'inherit', 'inherit'],
    maxBuffer: 256 * 1024 * 1024,
  });
}

// "[COLLECTION] name | ..." 블록 단위로 분할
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

async function fetchModels(): Promise<string[]> {
  console.log('  (Anthropic docs 에서 모델 목록 조회 중...)');
  let models: string[] = [];
  try {
    const res = await fetch(DOCS_URL, { signal: AbortSignal.timeout(5000) });
    const html = await res.text();
    // "Legacy models" 이전 섹션만 사용 (해당 문자열이 없으면 전체 HTML)
    const current = html.split('Legacy models')[0];
    const found = new Set<string>();
    for (const m of current.matchAll(/(Haiku|Sonnet|Opus) (\d+\.\d+)/g)) {
      found.add(`claude-${m[1].toLowerCase()}-${m[2].replace('.', '-')}`);
    }
    models = [...found].sort().reverse();
  } catch { /* 조회 실패 → alias fallback */ }

  // 크롤 실패 시 alias 3개 (CLI 가 alias 를 latest 로 항상 resolve)
  if (models.length === 0) models = ['haiku', 'sonnet', 'opus'];
  // 기본 모델을 항상 1번에 두어 Enter(default=1) 가 (default) 표시된 모델을 고르게 한다 (#177).
  models = [DEFAULT_MODEL, ...models.filter((m) => m !== DEFAULT_MODEL)];
  return models;
}

function buildBatchPrompt(dbName: string, batchSchema: string, names: string[]): string {
  return `아래는 MongoDB 데이터베이스 \`${dbName}\`의 컬렉션 정보 일부입니다:

\`\`\`
${batchSchema}
\`\`\`

위 컬렉션들 각각에 대해 \`collections/<이름>.md\` 파일을 작성하세요.
index.md 와 collection-mapping.md 는 생성하지 마세요 (이후 별도 단계에서 처리합니다).

## 작성할 파일 (경로 그대로 — 이름을 줄이거나 바꾸지 마세요)

${names.map((n) => `- ${ENTITY_DIR}/${n}.md`).join('\n')}

## collections/<이름>.md 형식

\`\`\`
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
- 각 필드의 한글 설명은 이름과 타입을 참고해 자연스럽게 작성하세요
`;
}

/** 배치를 돌며 모으는 진행 상황이라 바꿔 가며 쓴다 */
interface Progress { done: number; total: number; missing: string[]; unreadAnswer?: string }

// 배치 하나를 Claude CLI 로 처리하고 collections/*.md 생성 결과를 출력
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
  console.log(`\n  ⚠  파일이 생성되지 않은 컬렉션 ${missing.length}개: ${missing.join(', ')}`);
  console.log('     npm.cmd run schema (또는 schema.bat) 를 다시 실행해 "3) 부분 업데이트 — 직접 지정한 컬렉션만" 에 위 이름을 넣으세요.');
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

// DB 에서 지운 컬렉션의 상세 파일을 지운다. DB 의 컬렉션을 읽지 못했거나 만들지 못한 상세 파일이 있으면 남긴다.
function removeDropped(names: string[], missing: string[]): void {
  if (names.length === 0) return;
  if (missing.length > 0) {
    console.log(`  ⚠ DB 에서 지운 컬렉션이 있어도 남겨 둡니다. 만들지 못한 상세 파일: ${missing.join(', ')}`);
  } else if (runTsx('scripts/remove-dropped.ts', false).status !== 0) {
    console.log('  ⚠ DB 에서 지운 컬렉션을 정리하지 못했습니다. 위의 오류를 보고 전체 업데이트를 다시 실행하세요.');
  }
}

async function main(): Promise<void> {
  const dbName = readDbName();
  // 줄 단위 async iterator 로 읽는다 — 입력이 파이프로 미리 들어와도 줄이 버려지지 않음
  const rl = readline.createInterface({ input: process.stdin });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (question: string): Promise<string> => {
    process.stdout.write(question);
    const next = await lines.next();
    return next.done ? '' : next.value;
  };

  // ── AI 모델 선택 (#87) ──────────────────────────────────────────────────────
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
  // generate-index.ts 가 같은 모델을 쓰도록 전달
  process.env.CLAUDE_MODEL = model;
  CLAUDE_CHILD_ENV.CLAUDE_MODEL = model;
  console.log(`  선택된 모델: ${model}\n`);

  // ── 업데이트 범위 선택 (#83) ────────────────────────────────────────────────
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
    default:
      console.log(`잘못된 선택: ${modeChoice}`);
      process.exit(1);
  }
  rl.close();
  console.log(`  선택된 모드: ${mode}\n`);

  // ── [1/3] 스키마 추출 ──────────────────────────────────────────────────────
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

  // ── [2/3] 10개 배치로 분할 ─────────────────────────────────────────────────
  const batches: string[][][] = [];
  for (let i = 0; i < blocks.length; i += BATCH_SIZE) batches.push(blocks.slice(i, i + BATCH_SIZE));
  console.log(`[2/3] 배치 분할: 전체 ${batches.length}개 (배치당 최대 ${BATCH_SIZE}개)\n`);

  // ── [3/3] 배치별 LLM 호출 ──────────────────────────────────────────────────
  console.log(`[3/3] LLM 호출 시작 (모델: ${model})`);
  const progress: Progress = { done: 0, total: blocks.length, missing: [] };
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(`  ── 배치 ${i + 1}/${batches.length} (${batch.length}개 컬렉션) ──`);
    try {
      await runBatch(model, dbName, batch, progress);
    } catch (err) {
      console.log(`\n배치 ${i + 1} 오류:`);
      console.log((err as Error).message);
      if (progress.missing.length > 0) console.log(`\n  ⚠  앞 배치에서 생성되지 않은 컬렉션 ${progress.missing.length}개: ${progress.missing.join(', ')}. 배치 ${i + 1}부터는 끝내지 못했으니 오류를 해결하고 npm.cmd run schema 를 같은 범위로 다시 실행하세요.`);
      process.exit(1);
    }
  }
  console.log('');
  exitIfNothingMade(progress);

  if (mode !== 'full') {
    console.log(`  ✔ collections/ 부분 갱신 완료 (${progress.done}개)`);
  } else {
    removeDropped(blocks.map(nameOf), progress.missing);
    console.log('  ── 최종 단계: index.md · collection-mapping.md 생성 ──');
  }

  // MongoDB: index.md / collection-mapping.md 를 collections/*.md 스캔으로 항상 재생성
  runTsx('scripts/generate-index.ts', false);

  if (mode === 'full') {
    console.log('');
    if (fs.existsSync('index.md')) console.log('  ✔ index.md 생성 완료');
    if (fs.existsSync('collection-mapping.md')) console.log('  ✔ collection-mapping.md 생성 완료');
    if (fs.existsSync(ENTITY_DIR)) console.log(`  ✔ collections/ 생성 완료 (${progress.done}개)`);
  }
  reportMissing(progress.missing);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
