// 확인용 서버. 빌드한 CLI 로 Scaffolded Project 를 만들고, 접속 정보와 Schema Index 는
// 원래 폴더(첫 번째 git worktree)의 같은 이름 테스트 폴더에서 복사해 띄운다.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseEnv, stripVTControlCharacters } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATES = path.join(ROOT, 'templates/mac');
const WORK_DIR = path.join(ROOT, '.dev-servers');
const STATE_FILE = path.join(WORK_DIR, 'server.json');
const LOG_FILE = path.join(WORK_DIR, 'server.log');
const USAGE = `사용법: scripts/dev-servers.sh start <llm>-<db>   예: start claude-mysql
        scripts/dev-servers.sh stop`;

// CLI 가 보여 주는 선택지의 순서. 어긋나면 checkScaffolded 가 잡는다.
const PROVIDERS = ['claude', 'gemini', 'codex'];
const DATABASES = ['mongodb', 'mysql', 'postgresql', 'oracle', 'mssql'];
const DOWN = '\x1b[B';
const ENTER = '\r';
const CTRL_C = '\x03';

const SCAFFOLD_TIMEOUT_MS = 180_000;
const SERVER_TIMEOUT_MS = 60_000;
const STOP_TIMEOUT_MS = 5_000;

class UserError extends Error {}

// ── 준비 확인 ───────────────────────────────────────────────────────────────

function schemaIndexFiles(combo) {
  const entity = combo.endsWith('-mongodb') ? 'collection' : 'table';
  return ['index.md', `${entity}-mapping.md`, `${entity}s`];
}

function originalFolder() {
  const list = execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
  return list.split('\n')[0].replace(/^worktree /, '');
}

// Schema Index 를 만들기 전에는 템플릿의 자리표시 파일이 그대로 있다.
function isExtracted(source, template) {
  if (!fs.existsSync(source)) return false;
  if (fs.statSync(source).isDirectory()) return fs.readdirSync(source).some((name) => name.endsWith('.md'));
  return !fs.readFileSync(source).equals(fs.readFileSync(template));
}

function findMissing(sourceDir, combo) {
  if (!fs.existsSync(sourceDir)) return ['테스트 폴더'];
  const env = fs.existsSync(path.join(sourceDir, '.env')) ? [] : ['.env'];
  const schema = schemaIndexFiles(combo).filter(
    (name) => !isExtracted(path.join(sourceDir, name), path.join(TEMPLATES, combo, name)),
  );
  return [...env, ...schema];
}

function checkPrepared(sourceDir, combo) {
  const missing = findMissing(sourceDir, combo);
  if (missing.length === 0) return;
  throw new UserError(`${combo} 은 아직 준비되지 않았습니다: ${sourceDir}
없거나 준비 안 된 것: ${missing.join(', ')}
준비 방법:
  1. 테스트 폴더가 없으면 ${path.dirname(sourceDir)} 에서 npm run build 후 node dist/index.js ${combo} 로 만든다
  2. 그 폴더에서 .env.example 을 .env 로 복사하고 DB 접속 정보를 적는다
  3. DB 를 켜고 그 폴더에서 npm run schema 를 돌린다`);
}

// ── 프로젝트 만들기 ─────────────────────────────────────────────────────────

function cliAnswers(combo) {
  const [provider, database] = combo.split('-');
  return [
    ['LLM provider:', DOWN.repeat(PROVIDERS.indexOf(provider)) + ENTER],
    ['Database:', DOWN.repeat(DATABASES.indexOf(database)) + ENTER],
    ['DB 연동 방식:', ENTER],
    ['Package manager:', ENTER],
    // 자동 실행은 LLM 이 명령을 돌리는 것이라 취소한다.
    ['자동으로 실행할까요?', CTRL_C],
  ];
}

// 질문이 화면에 나올 때마다 답을 보낸다. 마지막 답 뒤에 입력을 닫아야 CLI 가 끝난다.
function answerPrompts(cli, answers) {
  let next = 0;
  let output = '';
  let answeredUpTo = 0;
  cli.stdout.on('data', (chunk) => {
    output += chunk;
    if (next >= answers.length || !output.slice(answeredUpTo).includes(answers[next][0])) return;
    answeredUpTo = output.length;
    cli.stdin.write(answers[next][1]);
    next += 1;
    if (next === answers.length) cli.stdin.end();
  });
  cli.stderr.on('data', (chunk) => { output += chunk; });
  return () => stripVTControlCharacters(output);
}

async function runCli(combo) {
  const env = { ...process.env };
  delete env.npm_config_user_agent; // 패키지 매니저의 기본 선택이 항상 npm 이 되게 한다
  const cli = spawn(process.execPath, [path.join(ROOT, 'dist/index.js'), combo], {
    cwd: WORK_DIR, env, timeout: SCAFFOLD_TIMEOUT_MS,
  });
  const readOutput = answerPrompts(cli, cliAnswers(combo));
  await new Promise((resolve) => { cli.on('close', resolve); });
  return readOutput();
}

function checkScaffolded(projectDir, combo, cliOutput) {
  const server = path.join(projectDir, 'server.ts');
  const matches = fs.existsSync(server)
    && fs.readFileSync(server).equals(fs.readFileSync(path.join(TEMPLATES, combo, 'server.ts')));
  const installed = fs.existsSync(path.join(projectDir, 'node_modules/tsx'));
  if (!matches || !installed) throw new UserError(`CLI 로 ${combo} 프로젝트를 만들지 못했습니다.\n${cliOutput}`);
}

function buildCli() {
  const build = spawnSync('npm', ['run', 'build'], { cwd: ROOT, encoding: 'utf8' });
  if (build.status !== 0) throw new UserError(`CLI 빌드 실패\n${build.stdout}${build.stderr}`);
}

async function scaffold(combo) {
  const projectDir = path.join(WORK_DIR, combo);
  buildCli();
  fs.rmSync(projectDir, { recursive: true, force: true });
  fs.mkdirSync(WORK_DIR, { recursive: true });
  checkScaffolded(projectDir, combo, await runCli(combo));
  return projectDir;
}

function copyPreparedFiles(sourceDir, projectDir, combo) {
  const erd = fs.existsSync(path.join(sourceDir, 'erd.mmd')) ? ['erd.mmd'] : [];
  for (const name of ['.env', ...schemaIndexFiles(combo), ...erd]) {
    fs.cpSync(path.join(sourceDir, name), path.join(projectDir, name), { recursive: true, dereference: true });
  }
}

export function withPort(envContent, port) {
  const others = envContent.split('\n').filter((line) => !/^\s*(export\s+)?PORT\s*=/.test(line));
  return [`PORT=${port}`, ...others].join('\n');
}

// run-cases.mjs 처럼 .env 에서 포트를 읽는 도구가 3111 의 다른 서버로 가지 않게 한다.
function writePort(projectDir, port) {
  const envFile = path.join(projectDir, '.env');
  fs.chmodSync(envFile, 0o600);
  fs.writeFileSync(envFile, withPort(fs.readFileSync(envFile, 'utf8'), port));
}

// ── 서버 ────────────────────────────────────────────────────────────────────

// 템플릿 서버는 포트가 쓰이고 있으면 그 프로세스를 죽인다. 그래서 같은 명령으로 비었는지 본다.
// 무작위로 고르는 것은 두 worktree 가 동시에 띄울 때 같은 포트를 고르지 않게 하기 위해서다.
function pickFreePort() {
  const port = 20_000 + Math.floor(Math.random() * 10_000);
  const lsof = spawnSync('lsof', ['-ti', `:${port}`], { encoding: 'utf8' });
  if (lsof.error) throw lsof.error;
  return lsof.stdout.trim() === '' ? port : pickFreePort();
}

function launch(projectDir, port) {
  const entry = path.join(projectDir, 'server.ts');
  const log = fs.openSync(LOG_FILE, 'w', 0o600);
  const server = spawn(process.execPath, ['--import', 'tsx', entry], {
    cwd: projectDir, detached: true, stdio: ['ignore', log, log], env: { ...process.env, PORT: String(port) },
  });
  fs.closeSync(log);
  server.unref();
  fs.writeFileSync(STATE_FILE, JSON.stringify({ pid: server.pid, entry }));
  return server;
}

async function waitUntilReady(server, url) {
  const deadline = Date.now() + SERVER_TIMEOUT_MS;
  while (Date.now() < deadline && server.exitCode === null && server.signalCode === null) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return true;
    await sleep(300);
  }
  return false;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 짧은 값(sa 등)이 낱말 가운데를 바꾸지 않게 낱말 단위로 찾는다. 비밀번호는 어디에 있든 바꾼다.
function valuePattern(key, value) {
  const inspected = value.replaceAll('\\', '\\\\'); // 객체를 console 로 찍을 때의 모양
  const escaped = [encodeURIComponent(value), JSON.stringify(value).slice(1, -1), inspected];
  const forms = [...new Set([value, ...escaped])].map(escapeRegExp).join('|');
  return key.includes('PASSWORD')
    ? new RegExp(forms, 'g')
    : new RegExp(`(?<![A-Za-z0-9_])(?:${forms})(?![A-Za-z0-9_])`, 'g');
}

export function hideConnectionInfo(text, envContent) {
  return Object.entries(parseEnv(envContent))
    .filter(([key, value]) => key.startsWith('DB_') && value)
    .sort(([a], [b]) => Number(b.includes('PASSWORD')) - Number(a.includes('PASSWORD')))
    .reduce((hidden, [key, value]) => hidden.replace(valuePattern(key, value), `<${key}>`), text);
}

// pid 는 다른 프로세스가 다시 쓸 수 있으므로, 명령줄에 이 worktree 의 server.ts 가 있는지 본다.
function isOurServer({ pid, entry }) {
  return spawnSync('ps', ['-ww', '-o', 'command=', '-p', String(pid)], { encoding: 'utf8' }).stdout.includes(entry);
}

// 서버가 띄운 LLM CLI 도 함께 끝나게 프로세스 그룹에 보낸다. launch 의 detached 가 그룹을 만든다.
async function terminate(state) {
  process.kill(-state.pid, 'SIGTERM');
  const deadline = Date.now() + STOP_TIMEOUT_MS;
  while (isOurServer(state)) {
    if (Date.now() > deadline) process.kill(-state.pid, 'SIGKILL');
    await sleep(100);
  }
}

async function stopServer() {
  if (!fs.existsSync(STATE_FILE)) return false;
  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  const running = isOurServer(state);
  if (running) await terminate(state);
  fs.rmSync(STATE_FILE);
  return running;
}

// ── 명령 ────────────────────────────────────────────────────────────────────

async function start(combo) {
  if (!fs.existsSync(TEMPLATES) || !fs.readdirSync(TEMPLATES).includes(combo)) {
    throw new UserError(`없는 조합입니다: ${combo}`);
  }
  const sourceDir = path.join(originalFolder(), combo);
  checkPrepared(sourceDir, combo);
  await stopServer();
  console.log(`${combo} 프로젝트를 만드는 중...`);
  const projectDir = await scaffold(combo);
  copyPreparedFiles(sourceDir, projectDir, combo);
  const port = pickFreePort();
  writePort(projectDir, port);
  const url = `http://localhost:${port}`;
  await serve(projectDir, port, url);
  console.log(`확인용 서버: ${url}\n끄기: scripts/dev-servers.sh stop`);
}

async function serve(projectDir, port, url) {
  const server = launch(projectDir, port);
  if (await waitUntilReady(server, url)) return;
  await stopServer();
  const log = fs.readFileSync(LOG_FILE, 'utf8');
  const env = fs.readFileSync(path.join(projectDir, '.env'), 'utf8');
  throw new UserError(`서버가 뜨지 않았습니다. DB 가 켜져 있는지 확인하세요.\n${hideConnectionInfo(log, env)}`);
}

async function stop() {
  console.log((await stopServer()) ? '확인용 서버를 껐습니다.' : '켜진 확인용 서버가 없습니다.');
}

async function main([command, combo, ...rest]) {
  if (command === 'start' && combo && rest.length === 0) return start(combo);
  if (command === 'stop' && combo === undefined) return stop();
  throw new UserError(USAGE);
}

if (fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof UserError ? error.message : error);
    process.exitCode = 1;
  });
}
