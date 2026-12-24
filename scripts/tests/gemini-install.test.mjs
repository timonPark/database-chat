// Gemini 로 만든 프로젝트의 설치 안내를 본다. 진짜 스캐폴더로 만들고, node, npm, agy 는 가짜를 쓴다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --test scripts/tests/gemini-install.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TESTS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TESTS, '../..');
const ON_WINDOWS = process.platform === 'win32';
const NOT_WINDOWS = !ON_WINDOWS && 'cmd 는 Windows 에만 있다';
const HOMEBREW_AGY = fs.existsSync('/opt/homebrew/bin/agy') && '이 PC 의 /opt/homebrew/bin/agy 를 숨길 수 없다';
const DATABASES = ['mongodb', 'mysql', 'postgresql', 'oracle', 'mssql'];
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'gemini-install-'));
after(() => fs.rmSync(WORK, { recursive: true }));

function scaffold(platform, database) {
  const dir = fs.mkdtempSync(path.join(WORK, `${platform}-${database}-`));
  const load = ['tsx', pathToFileURL(path.join(TESTS, 'scaffold-answers.mjs')).href].flatMap((name) => ['--import', name]);
  const env = { ...process.env, SCAFFOLD: JSON.stringify({ platform, answers: ['gemini', database, 'existing', 'npm'] }) };
  execFileSync(process.execPath, [...load, 'src/index.ts', dir], { cwd: ROOT, env, windowsHide: true });
  return dir;
}

function filesWith(dir, text) {
  const files = fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  return files.map((entry) => path.join(entry.parentPath, entry.name)).filter((file) => fs.readFileSync(file, 'utf8').includes(text));
}

// `# AGY_CLI_PATH=...` 처럼 주석으로 둔 것은 기본값이 없는 선택 항목이다
function llmSettings(envExample) {
  const lines = [...envExample.matchAll(/^(# )?((?:GEMINI|AGY)_\w+)=(.*?)\r?$/gm)];
  return lines.map(([, optional, name, value]) => [name, optional ? '(선택)' : value]);
}

function readmeSettings(readme) {
  return [...readme.matchAll(/^\| `((?:GEMINI|AGY)_\w+)` \|.*\| `(.*)` \|$/gm)].map(([, name, value]) => [name, value]);
}

function fakeShellCommands(name, commands, exitCode = 0) {
  const dir = path.join(WORK, name);
  fs.mkdirSync(dir, { recursive: true });
  for (const [command, output] of Object.entries(commands)) fs.writeFileSync(path.join(dir, command), `#!/bin/sh\necho "${output}"\nexit ${exitCode}\n`, { mode: 0o755 });
  return dir;
}

function fakeCmdCommands(name, commands, exitCode = 0) {
  const dir = path.join(WORK, name);
  fs.mkdirSync(dir, { recursive: true });
  for (const [command, output] of Object.entries(commands)) fs.writeFileSync(path.join(dir, `${command}.cmd`), `@echo ${output}\r\n@exit /b ${exitCode}\r\n`);
  return dir;
}

function withSearchPath(searchPath) {
  const kept = Object.entries(process.env).filter(([key]) => !/^(path|AGY_CLI_PATH)$/i.test(key));
  return { ...Object.fromEntries(kept), [ON_WINDOWS ? 'Path' : 'PATH']: searchPath };
}

// Windows 에서 PATH 의 bash 는 WSL 일 수 있어 Git 의 것을 쓴다
function bashPath() {
  if (!ON_WINDOWS) return 'bash';
  return path.resolve(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '../../../bin/bash.exe');
}

function runInstallSh(dir, fakes) {
  const env = withSearchPath([fakes, ...(ON_WINDOWS ? [] : ['/usr/bin', '/bin'])].join(path.delimiter));
  return spawnSync(bashPath(), ['install.sh'], { cwd: dir, env, input: '\n', encoding: 'utf8', timeout: 20000, windowsHide: true });
}

// 한국어 Windows 의 콘솔처럼 949 에서 시작한다
function runInstallBat(dir, fakes) {
  const env = withSearchPath([fakes, path.join(process.env.SystemRoot, 'System32')].join(';'));
  return spawnSync('cmd.exe', ['/d', '/s', '/c', '"chcp 949 >nul & .\\install.bat"'], {
    cwd: dir, env, input: '\r\n\r\n\r\n', encoding: 'utf8', timeout: 20000, windowsHide: true, windowsVerbatimArguments: true,
  });
}

const RUNNERS = [
  { script: 'install.sh', run: runInstallSh, fake: fakeShellCommands, extension: '', skip: false, skipMissing: HOMEBREW_AGY },
  { script: 'install.bat', run: runInstallBat, fake: fakeCmdCommands, extension: '.cmd', skip: NOT_WINDOWS, skipMissing: NOT_WINDOWS },
];
const BASE = { node: '22', npm: 'FAKE npm' };

// install.bat 의 표준 오류는 보지 않는다. 세 provider 가 함께 쓰는 주석의 한글 줄이 이어져 있어 cmd 의 오류 문구가 섞인다.
function assertFinished(result) {
  assert.deepEqual([result.status, result.stdout.match(/FAKE npm/g)?.length], [0, 2], result.stdout + result.stderr);
}

for (const platform of ['darwin', 'win32']) {
  for (const database of DATABASES) {
    test(`${platform} gemini-${database}: API 키 안내가 없고 README 의 변수가 .env.example 과 같다`, () => {
      const dir = scaffold(platform, database);
      assert.deepEqual(filesWith(dir, 'GEMINI_API_KEY'), []);
      const expected = llmSettings(fs.readFileSync(path.join(dir, '.env.example'), 'utf8'));
      assert.deepEqual(expected.map(([name]) => name), ['GEMINI_MODEL', 'GEMINI_PRINT_TIMEOUT', 'AGY_CLI_PATH']);
      assert.deepEqual(readmeSettings(fs.readFileSync(path.join(dir, 'README.md'), 'utf8')), expected);
    });
  }
}

for (const { script, run, fake, extension, skip, skipMissing } of RUNNERS) {
  test(`${script}: PATH 에 agy 가 있으면 버전을 알리고 설치를 마친다`, { skip }, () => {
    const result = run(scaffold('darwin', 'mysql'), fake(`${script}-with-agy`, { ...BASE, agy: '1.2.3 (abc) x64' }));
    assertFinished(result);
    assert.match(result.stdout, /Antigravity CLI ?\(agy\) 1\.2\.3 \(abc\) x64/);
  });

  test(`${script}: agy 가 없으면 설치와 로그인 방법을 알리고 설치를 이어 간다`, { skip: skipMissing }, () => {
    const result = run(scaffold('darwin', 'mysql'), fake(`${script}-without-agy`, BASE));
    assertFinished(result);
    assert.match(result.stdout, /https:\/\/antigravity\.google\/docs\/cli\/install/);
    assert.match(result.stdout, /agy login/);
  });

  test(`${script}: .env 의 AGY_CLI_PATH 를 PATH 의 agy 보다 먼저 쓴다`, { skip }, () => {
    const dir = scaffold('darwin', 'mysql');
    const custom = path.join(fake(`my tools ${script}`, { agy: '9.9.9' }), `agy${extension}`);
    fs.writeFileSync(path.join(dir, '.env'), `DB_HOST=localhost\n AGY_CLI_PATH="${custom}"\r\n`);
    const result = run(dir, fake(`${script}-with-agy`, { ...BASE, agy: '1.2.3' }));
    assertFinished(result);
    assert.match(result.stdout, /\(agy\) 9\.9\.9/);
  });

  test(`${script}: AGY_CLI_PATH 가 비었거나 틀리거나 실패하면 PATH 의 agy 를 쓴다`, { skip }, () => {
    const broken = path.join(fake(`${script}-broken`, { agy: 'boom' }, 1), `agy${extension}`);
    for (const value of ['', path.join(WORK, 'no-such-agy'), broken]) {
      const dir = scaffold('darwin', 'mysql');
      fs.writeFileSync(path.join(dir, '.env'), `AGY_CLI_PATH=${value}\n`);
      const result = run(dir, fake(`${script}-with-agy`, { ...BASE, agy: '1.2.3' }));
      assertFinished(result);
      assert.match(result.stdout, /\(agy\) 1\.2\.3/);
    }
  });
}

for (const { script, run, fake, extension, skip } of RUNNERS) {
  test(`${script}: AGY_CLI_PATH 의 값 뒤에 주석이 있어도 설치를 마친다`, { skip }, () => {
    const dir = scaffold('darwin', 'mysql');
    const custom = path.join(fake(`${script}-custom`, { agy: '9.9.9' }), `agy${extension}`);
    fs.writeFileSync(path.join(dir, '.env'), `AGY_CLI_PATH="${custom}" # my (local) agy\n`);
    assertFinished(run(dir, fake(`${script}-with-agy`, { ...BASE, agy: '1.2.3' })));
  });
}

test('install.bat: agy 를 확인하는 단계에 한글이 든 줄이 바로 이어지지 않는다', () => {
  const lines = fs.readFileSync(path.join(scaffold('darwin', 'mysql'), 'install.bat'), 'utf8').split('\r\n');
  const step = lines.slice(lines.findIndex((line) => line.includes('[2/5]')), lines.findIndex((line) => line.includes('3/5.')));
  const hasKorean = (line = '') => /[^\x00-\x7f]/.test(line);
  assert.ok(step.length > 5);
  assert.deepEqual(step.filter((line, index) => hasKorean(line) && hasKorean(step[index + 1])), []);
});
