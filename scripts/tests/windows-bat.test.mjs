// Windows 템플릿의 .bat 이 끝까지 도는지 본다. node, npm, LLM CLI 는 가짜를 쓰고, 한 번에 하나씩 창을 숨겨 돌린다.
// 돌리기 (Windows, 저장소 루트에서): node --test scripts/tests/windows-bat.test.mjs
// 조합 하나만: node --test --test-name-pattern=claude-mysql scripts/tests/windows-bat.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const TEMPLATES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../templates/windows');
const NOT_WINDOWS = process.platform !== 'win32' && 'cmd 는 Windows 에만 있다';
const CLI = { claude: 'claude', codex: 'codex', gemini: 'agy' };
const CLI_MISSING = {
  claude: ['Claude CLI 를 PATH 에서 찾지 못했습니다.', 'irm https://claude.ai/install.ps1 | iex'],
  codex: ['OpenAI Codex CLI 를 PATH 에서 찾지 못했습니다.', 'irm https://chatgpt.com/codex/install.ps1 | iex'],
  gemini: ['Antigravity CLI (agy) 를 PATH 에서 찾지 못했습니다.', 'irm https://antigravity.google/cli/install.ps1 | iex'],
};
const INSTALLED = ['node_modules/', 'tables/', 'collections/', 'index.md'];
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'windows-bat-'));
after(() => fs.rmSync(WORK, { recursive: true }));

// failing 에 든 명령은 실패 코드로 끝난다
function fakeCommands(name, commands, failing = []) {
  const dir = path.join(WORK, name);
  fs.mkdirSync(dir, { recursive: true });
  for (const command of commands) fs.writeFileSync(path.join(dir, `${command}.cmd`), `@echo FAKE ${command} %*\r\n@exit /b ${failing.includes(command) ? 1 : 0}\r\n`);
  return dir;
}

function projectFrom(combo, extra) {
  const dir = fs.mkdtempSync(path.join(WORK, `${combo}-`));
  const names = fs.readdirSync(path.join(TEMPLATES, combo)).filter((name) => name.endsWith('.bat') || name === '.env.example');
  for (const name of names) fs.copyFileSync(path.join(TEMPLATES, combo, name), path.join(dir, name));
  for (const name of extra) {
    if (name.endsWith('/')) fs.mkdirSync(path.join(dir, name));
    else fs.writeFileSync(path.join(dir, name), 'KEEP=1\r\n');
  }
  return dir;
}

// 한국어 Windows 의 콘솔처럼 949 에서 시작한다. 숨긴 창에도 콘솔이 있어야 .bat 의 chcp 65001 이 듣는다.
function runBat(dir, bat, fakes) {
  const searchPath = [fakes, path.join(process.env.SystemRoot, 'System32')].join(';');
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(path|NoDefaultCurrentDirectoryInExePath)$/i.test(key)));
  const result = spawnSync('cmd.exe', ['/d', '/s', '/c', `"chcp 949 >nul & .\\${bat}"`], {
    cwd: dir, env: { ...env, Path: searchPath }, input: '\r\n\r\n\r\n', encoding: 'utf8', timeout: 20000, windowsHide: true, windowsVerbatimArguments: true,
  });
  const npmCalls = [...result.stdout.matchAll(/^FAKE npm (.*?)\s*$/gm)].map((match) => match[1]);
  return { ...result, npmCalls };
}

function assertInstalled(result) {
  assert.equal(result.stderr, '');
  assert.deepEqual(result.npmCalls, ['install', 'start']);
}

const combos = fs.readdirSync(TEMPLATES, { withFileTypes: true }).filter((entry) => entry.isDirectory());
for (const { name: combo } of combos) {
  const [provider, database] = combo.split('-');
  const databaseLine = database === 'oracle' ? 'DB_SERVICE_NAME=<서비스명>' : 'DB_DATABASE=<데이터베이스명>';

  test(`${combo}: install.bat 은 .env 를 만들고 서버를 시작한다`, { skip: NOT_WINDOWS }, () => {
    const dir = projectFrom(combo, []);
    const result = runBat(dir, 'install.bat', fakeCommands('with-cli', ['node', 'npm', CLI[provider]]));
    assertInstalled(result);
    assert.ok(result.stdout.includes(databaseLine), result.stdout);
    assert.deepEqual(fs.readFileSync(path.join(dir, '.env')), fs.readFileSync(path.join(dir, '.env.example')));
  });

  test(`${combo}: install.bat 은 LLM CLI 가 없으면 알리고, 있던 .env 는 그대로 둔다`, { skip: NOT_WINDOWS }, () => {
    const dir = projectFrom(combo, ['.env']);
    const result = runBat(dir, 'install.bat', fakeCommands('without-cli', ['node', 'npm']));
    assertInstalled(result);
    for (const line of CLI_MISSING[provider]) assert.ok(result.stdout.includes(line), result.stdout);
    assert.equal(fs.readFileSync(path.join(dir, '.env'), 'utf8'), 'KEEP=1\r\n');
  });

  test(`${combo}: install.bat 은 node 가 없거나 npm install 이 실패하면 알리고 멈춘다`, { skip: NOT_WINDOWS }, () => {
    const noNode = runBat(projectFrom(combo, []), 'install.bat', fakeCommands('without-node', ['npm']));
    assert.deepEqual([noNode.stderr, noNode.npmCalls, noNode.status], ['', [], 1]);
    assert.ok(noNode.stdout.includes('https://nodejs.org 에서 Node.js 20.19 이상을 설치하세요.'), noNode.stdout);

    const dir = projectFrom(combo, []);
    const npmFails = runBat(dir, 'install.bat', fakeCommands('npm-fails', ['node', 'npm', CLI[provider]], ['npm']));
    assert.deepEqual([npmFails.stderr, npmFails.npmCalls, npmFails.status], ['', ['install'], 1]);
    assert.ok(npmFails.stdout.includes('[오류] npm install 실패'), npmFails.stdout);
    assert.equal(fs.existsSync(path.join(dir, '.env')), false);
  });

  // cmd 는 한글(UTF-8)이 든 줄이 바로 이어지면 줄 위치를 잃고 줄의 일부를 명령으로 실행할 때가 있다. 문구에 따라 우연히 돌기도 해서 따로 본다.
  test(`${combo}: .bat 에 한글이 든 줄이 바로 이어지지 않는다`, () => {
    const hasKorean = (line = '') => /[^\x00-\x7f]/.test(line);
    for (const bat of ['install.bat', 'start.bat', 'schema.bat', 'erd.bat']) {
      const lines = fs.readFileSync(path.join(TEMPLATES, combo, bat), 'utf8').split(/\r?\n/);
      assert.deepEqual(lines.filter((line, index) => hasKorean(line) && hasKorean(lines[index + 1])), [], bat);
    }
  });

  for (const [bat, npmCall] of [['start.bat', 'start'], ['schema.bat', 'run schema'], ['erd.bat', 'run erd']]) {
    test(`${combo}: ${bat} 은 설치 전이면 알리고, 설치 뒤에는 npm ${npmCall} 을 부른다`, { skip: NOT_WINDOWS }, () => {
      const fakes = fakeCommands('with-cli', ['node', 'npm', CLI[provider]]);
      const before = runBat(projectFrom(combo, []), bat, fakes);
      assert.deepEqual([before.stderr, before.npmCalls, before.status], ['', [], 1]);
      assert.ok(before.stdout.includes('[!] node_modules'), before.stdout);

      const installed = runBat(projectFrom(combo, [...INSTALLED, '.env']), bat, fakes);
      assert.deepEqual([installed.stderr, installed.npmCalls], ['', [npmCall]]);
    });
  }
}
