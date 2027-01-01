// Windows 에서 프로젝트를 만들 때의 자동 실행이 LLM CLI(claude, codex)를 앱과 같은 곳에서 찾는지 본다 (#408).
// 진짜 스캐폴더를 자동 실행까지 돌리고, CLI 와 npm 은 흉내를 쓴다. 앱이 쓰는 dotenv 와 tsx 만 진짜로 받는다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-auto-run-cli.test.mjs
import assert from 'node:assert/strict';
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TESTS = path.dirname(fileURLToPath(import.meta.url));
const SKIP = process.platform !== 'win32' && 'Windows 의 경로로 시험한다';
const CLIS = {
  claude: { label: 'Claude', variable: 'CLAUDE_CLI_PATH', install: 'irm https://claude.ai/install.ps1 | iex',
    exe: '.local/bin/claude.exe', npmTarget: 'node_modules/@anthropic-ai/claude-code/cli.js' },
  codex: { label: 'Codex', variable: 'CODEX_CLI_PATH', install: 'irm https://chatgpt.com/codex/install.ps1 | iex',
    exe: 'Local/Programs/OpenAI/Codex/bin/codex.exe', npmTarget: 'node_modules/@openai/codex/bin/codex.js' },
};
let work;
let home; // 사용자 폴더를 대신한다. 이름에 공백과 한글이 있다

function put(name, content = '') {
  const file = path.join(home, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const putScript = (name, version) => put(name, `if (process.argv[2] === '--version') console.log('${version}');\n`);

// npm 이 만드는 래퍼. 버전을 답하는 .js 를 node 로 실행한다
function putNpmShim(dir, name, version) {
  const target = CLIS[name].npmTarget;
  putScript(`${dir}/${target}`, version);
  return put(`${dir}/${name}.cmd`, `@"${process.execPath}"  "%~dp0\\${target.replaceAll('/', '\\')}" %*\r\n`);
}

function autoRun(provider, { onPath = [], ...extra } = {}) {
  const load = ['tsx', pathToFileURL(path.join(TESTS, 'scaffold-answers.mjs')).href]
    .flatMap((name) => ['--import', name === 'tsx' ? import.meta.resolve('tsx') : name]);
  const kept = Object.entries(process.env).filter(([key]) => !/^(path|(claude|codex)_.*)$/i.test(key));
  const env = {
    ...Object.fromEntries(kept),
    PATH: [path.join(work, 'bin'), ...onPath, path.join(process.env.SystemRoot, 'System32')].join(';'),
    USERPROFILE: home, LOCALAPPDATA: path.join(home, 'Local'), APPDATA: path.join(home, 'Roaming'),
    SCAFFOLD: JSON.stringify({ platform: 'win32', answers: [provider, 'mysql', 'existing', 'npm', true], toEnd: true }),
    ...extra,
  };
  const result = spawnSync(process.execPath, [...load, path.resolve(TESTS, '../../src/index.ts'), 'app'],
    { cwd: home, env, encoding: 'utf8', windowsHide: true, timeout: 60000 });
  return { output: result.stdout + result.stderr, hasEnv: fs.existsSync(path.join(home, 'app/.env')) };
}

function assertPassed({ output, hasEnv }, version) {
  assert.ok(output.includes(version), output);
  assert.match(output, /\[2\/2\] \.env 파일 생성 완료/);
  assert.ok(hasEnv);
}

describe('Windows 자동 실행의 CLI 확인', { skip: SKIP }, () => {
  before(() => {
    work = fs.mkdtempSync(path.join(os.tmpdir(), 'auto-run-cli-'));
    execSync('npm install dotenv@16 tsx@4 --no-audit --no-fund --no-package-lock', { cwd: work, stdio: 'ignore', windowsHide: true });
    fs.mkdirSync(path.join(work, 'bin'));
    fs.writeFileSync(path.join(work, 'bin/npm.cmd'), '@exit /b 0\r\n'); // 앱은 위 폴더의 node_modules 를 쓴다
  });
  beforeEach(() => { home = fs.mkdtempSync(path.join(work, '홍 길동-')); });
  after(() => fs.rmSync(work, { recursive: true }));

  for (const [name, { label, variable, install, exe }] of Object.entries(CLIS)) {
    test(`${name}: PATH 에 없어도 표준 설치 위치의 .exe 로 통과한다`, () => {
      fs.copyFileSync(process.execPath, put(exe)); // --version 에 답하는 진짜 .exe
      assertPassed(autoRun(name), process.version);
    });

    test(`${name}: PATH 에 없어도 npm 의 전역 폴더에서 찾는다`, () => {
      putNpmShim('Roaming/npm', name, 'from-npm 1.2.3');
      assertPassed(autoRun(name), 'from-npm 1.2.3');
    });

    test(`${name}: PATH 에 있으면 지금처럼 통과한다`, () => {
      const shim = putNpmShim('tools', name, 'from-path 1.2.3');
      assertPassed(autoRun(name, { onPath: [path.dirname(shim)] }), 'from-path 1.2.3');
    });

    test(`${name}: 환경변수 ${variable} 로 준 경로를 PATH 보다 먼저 쓰고, .env 에는 적지 않는다`, () => {
      const onPath = putNpmShim('tools', name, 'from-path 1.2.3');
      const mine = putNpmShim('내 도구', name, 'from-variable 1.2.3');
      const result = autoRun(name, { onPath: [path.dirname(onPath)], [variable]: mine });
      assertPassed(result, 'from-variable 1.2.3');
      assert.doesNotMatch(fs.readFileSync(path.join(home, 'app/.env'), 'utf8'), new RegExp(`^${variable}=`, 'm'));
    });

    test(`${name}: 어디에도 없으면 CLI 확인에서 멈추고 앱과 같은 설치 방법을 알린다`, () => {
      const { output, hasEnv } = autoRun(name);
      assert.match(output, new RegExp(`\\[1/2\\] ${label} CLI 확인 실패`));
      assert.ok(output.includes(`${label} CLI를 찾지 못했습니다. PowerShell에서 ${install} 로 설치하고`), output);
      assert.ok(output.includes(`.env 의 ${variable} 에 ${name}.exe 경로를 적고`), output);
      assert.match(output, /자동 설정을 중단합니다/);
      assert.equal(hasEnv, false);
    });

    test(`${name}: 찾은 CLI 가 실패하면 없다고 하지 않고 종료 코드를 알린다`, () => {
      const broken = put('cli.js', 'console.error("broken cli"); process.exit(3);\n');
      const { output, hasEnv } = autoRun(name, { [variable]: broken });
      assert.match(output, /broken cli/);
      assert.match(output, new RegExp(`${label} CLI 확인 실패[\\s\\S]*--version[\\s\\S]*종료 코드 3`));
      assert.doesNotMatch(output, /찾지 못했습니다|찾을 수 없습니다/);
      assert.equal(hasEnv, false);
    });
  }
});
