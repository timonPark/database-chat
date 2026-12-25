// Windows 템플릿이 LLM CLI(claude, codex, agy)를 찾는 순서와, 못 찾았을 때의 안내를 본다. 진짜 CLI 는 쓰지 않는다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --import tsx --test scripts/tests/find-cli.test.mjs
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { composeTemplate } from '../compose-template.mjs';

const TEMPLATES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../templates');
const COMBOS = fs.readdirSync(path.join(TEMPLATES, 'windows'));
const SKIP = process.platform !== 'win32' && 'Windows 의 경로로 시험한다';
const STARTED_IN = process.cwd();
const NODE = process.execPath;
const WINGET = 'Local/Microsoft/WinGet';
const CLIS = {
  claude: {
    variable: 'CLAUDE_CLI_PATH',
    install: 'irm https://claude.ai/install.ps1 | iex',
    locations: ['.local/bin/claude.exe', `${WINGET}/Links/claude.exe`, `${WINGET}/Packages/Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe/claude.exe`],
    npmTarget: 'node_modules/@anthropic-ai/claude-code/bin/claude.exe',
  },
  codex: {
    variable: 'CODEX_CLI_PATH',
    install: 'irm https://chatgpt.com/codex/install.ps1 | iex',
    locations: ['Local/Programs/OpenAI/Codex/bin/codex.exe', `${WINGET}/Links/codex.exe`,
      `${WINGET}/Packages/OpenAI.Codex_Microsoft.Winget.Source_8wekyb3d8bbwe/codex-x86_64-pc-windows-msvc.exe`, `${WINGET}/Packages/OpenAI.Codex_Microsoft.Winget.Source_8wekyb3d8bbwe/codex-aarch64-pc-windows-msvc.exe`],
    npmTarget: 'node_modules/@openai/codex/bin/codex.js',
  },
  agy: {
    variable: 'AGY_CLI_PATH',
    install: 'irm https://antigravity.google/cli/install.ps1 | iex',
    locations: ['Local/agy/bin/agy.exe', `${WINGET}/Links/agy.exe`, `${WINGET}/Packages/Google.AntigravityCLI_Microsoft.Winget.Source_8wekyb3d8bbwe/agy.exe`],
  },
};
let work;
let home; // 사용자 폴더를 대신한다. 시험마다 비운다
let cli;

function put(name, content = '') {
  const file = path.join(home, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

// npm 이 만드는 래퍼. .exe 는 바로, .js 는 node 로 실행한다
function putNpmShim(dir, name, target) {
  const file = put(`${dir}/${target}`);
  const windowsTarget = target.replaceAll('/', '\\');
  const run = target.endsWith('.js') ? `"%_prog%"  "%dp0%\\${windowsTarget}" %*` : `"%dp0%\\${windowsTarget}"   %*`;
  put(`${dir}/${name}.cmd`, `@ECHO off\r\nIF EXIST "%dp0%\\node.exe" (\r\n  SET "_prog=%dp0%\\node.exe"\r\n)\r\nendLocal & ${run}\r\n`);
  return file;
}

const commandFor = (file) => (file.endsWith('.js') ? { cmd: NODE, prefixArgs: [file] } : { cmd: file, prefixArgs: [] });
const envWith = (extra = {}) => ({
  PATH: '', USERPROFILE: home, LOCALAPPDATA: path.join(home, 'Local'), APPDATA: path.join(home, 'Roaming'), ...extra,
});

describe('LLM CLI 찾기', { skip: SKIP }, () => {
  before(async () => {
    work = fs.mkdtempSync(path.join(os.tmpdir(), 'find-cli-'));
    fs.cpSync(path.join(TEMPLATES, 'shared/windows/common/scripts/find-cli.ts'), path.join(work, 'find-cli.ts'));
    fs.writeFileSync(path.join(work, 'package.json'), '{"type": "module"}');
    execSync('npm install dotenv@16 --no-audit --no-fund --no-package-lock', { cwd: work, stdio: 'ignore', windowsHide: true });
    cli = await import(pathToFileURL(path.join(work, 'find-cli.ts')));
  });
  beforeEach(() => {
    process.chdir(STARTED_IN);
    home = fs.mkdtempSync(path.join(work, 'home with space-'));
    process.chdir(home); // .env 를 읽는 폴더
  });
  after(() => {
    process.chdir(STARTED_IN);
    fs.rmSync(work, { recursive: true });
  });

  for (const [name, { variable, install, locations, npmTarget }] of Object.entries(CLIS)) {
    for (const location of locations) {
      test(`${name}: PATH 에 없어도 ${location} 에서 찾는다`, () => {
        const file = put(location);
        assert.deepEqual(cli.findCli(name, envWith()), commandFor(file));
      });
    }

    test(`${name}: PATH 에 있으면 표준 설치 위치보다 먼저 쓴다`, () => {
      put(locations[0]);
      const file = put(`tools/${name}.exe`);
      assert.deepEqual(cli.findCli(name, envWith({ PATH: `C:\\none;"${path.dirname(file)}"` })), commandFor(file));
    });

    test(`${name}: PATH 의 앞 폴더에 있는 것을 쓴다`, () => {
      const target = putNpmShim('npm', name, npmTarget ?? `node_modules/agy/${name}.exe`);
      const exe = put(`tools/${name}.exe`);
      const [npm, tools] = [path.join(home, 'npm'), path.join(home, 'tools')];
      assert.deepEqual(cli.findCli(name, envWith({ PATH: `${npm};${tools}` })), commandFor(target));
      assert.deepEqual(cli.findCli(name, envWith({ PATH: `${tools};${npm}` })), commandFor(exe));
    });

    test(`${name}: ${variable} 를 PATH 보다 먼저 쓴다. 환경변수에 없으면 .env 에서 읽는다`, () => {
      const onPath = put(`tools/${name}.exe`);
      const [fromFile, fromShell] = [put('mine/a.exe'), put('mine/b.exe')];
      put('.env', `DB_USER_PASSWORD=probe\r\n${variable}=${fromFile} # 내 CLI\r\n`);
      const env = envWith({ PATH: path.dirname(onPath) });
      assert.deepEqual(cli.findCli(name, env), commandFor(fromFile));
      assert.deepEqual(cli.findCli(name, { ...env, [variable]: fromShell }), commandFor(fromShell));
      assert.equal(process.env.DB_USER_PASSWORD, undefined);
    });

    test(`${name}: ${variable} 에 .cmd, .js, 확장자 없는 경로를 적어도 된다`, () => {
      const target = putNpmShim('npm', name, npmTarget ?? `node_modules/agy/${name}.exe`);
      put(`npm/${name}`, '#!/bin/sh\n'); // npm 이 .cmd 옆에 함께 만드는 셸 스크립트
      for (const written of [`npm/${name}.cmd`, `npm/${name}`]) {
        assert.deepEqual(cli.findCli(name, envWith({ [variable]: path.join(home, written) })), commandFor(target), written);
      }
      const js = put('mine/cli.js');
      assert.deepEqual(cli.findCli(name, envWith({ [variable]: js })), commandFor(js));
    });

    test(`${name}: ${variable} 가 비었거나 없는 파일이거나 폴더면 PATH 에서 찾는다`, () => {
      const onPath = put(`tools/${name}.exe`);
      const env = envWith({ PATH: path.dirname(onPath) });
      for (const wrong of ['', '  ', 'C:\\none\\cli.exe', path.dirname(onPath)]) {
        assert.deepEqual(cli.findCli(name, { ...env, [variable]: wrong }), commandFor(onPath), wrong);
      }
    });

    test(`${name}: 가리키는 파일이 없는 래퍼는 건너뛴다`, () => {
      const target = putNpmShim('npm', name, npmTarget ?? `node_modules/agy/${name}.exe`);
      fs.rmSync(target);
      const file = put(locations[0]);
      assert.deepEqual(cli.findCli(name, envWith({ PATH: path.join(home, 'npm') })), commandFor(file));
    });

    test(`${name}: 이름만 같은 다른 프로그램의 래퍼는 건너뛰고, ${variable} 로 지정하면 쓴다`, () => {
      const other = put('editor/resources/app/out/cli.js');
      put('editor/Editor.exe');
      const wrapper = put(`editor/bin/${name}.cmd`, '@echo off\r\n"%~dp0..\\Editor.exe" "%~dp0..\\resources\\app\\out\\cli.js" %*\r\n');
      const file = put(`tools/${name}.exe`);
      const env = envWith({ PATH: `${path.dirname(wrapper)};${path.dirname(file)}` });
      assert.deepEqual(cli.findCli(name, env), commandFor(file));
      assert.deepEqual(cli.findCli(name, { ...env, [variable]: wrapper }), commandFor(other));
    });

    test(`${name}: 이름에 버전이나 플랫폼이 붙은 실행 파일의 래퍼도 쓴다`, () => {
      const file = put(`tools/${name}-x86_64-pc-windows-msvc.exe`);
      const wrapper = put(`tools/${name}.cmd`, `@"%~dp0\\${path.basename(file)}" %*\r\n`);
      assert.deepEqual(cli.findCli(name, envWith({ PATH: path.dirname(wrapper) })), commandFor(file));
    });

    test(`${name}: ${variable} 에 적은 상대 경로를 절대 경로로 바꾼다`, () => {
      const file = put('mine/cli.exe'); // 서버는 다른 폴더에서 CLI 를 실행한다
      assert.deepEqual(cli.findCli(name, envWith({ [variable]: 'mine\\cli.exe' })), commandFor(file));
    });

    test(`${name}: 어디에도 없으면 이름을 그대로 돌려주고, 안내에 설치 방법과 ${variable} 를 적는다`, () => {
      assert.deepEqual(cli.findCli(name, envWith()), { cmd: name, prefixArgs: [] });
      const missing = Object.assign(new Error('spawn ENOENT'), { code: 'ENOENT' });
      for (const message of [cli.chatErrorMessage(name, missing), cli.scriptErrorMessage(name, missing)]) {
        for (const part of ['찾지 못했습니다', install, `${name} 를 실행해 로그인`, variable]) assert.ok(message.includes(part), message);
      }
      assert.equal(cli.chatErrorMessage(name, new Error('다른 오류')), '다른 오류');
      assert.equal(cli.scriptErrorMessage(name, new Error('다른 오류')), '다른 오류');
    });
  }

  for (const name of ['claude', 'codex']) {
    test(`${name}: PATH 에 없어도 npm 의 전역 폴더에서 찾는다`, () => {
      const target = putNpmShim('Roaming/npm', name, CLIS[name].npmTarget);
      assert.deepEqual(cli.findCli(name, envWith()), commandFor(target));
    });
  }

  test('agy: 래퍼에 적힌 환경변수를 풀어 찾는다', () => {
    const exe = put('Local/agy/custom/agy.exe');
    put('apps/agy.cmd', '@"%LOCALAPPDATA%\\agy\\custom\\agy.exe" %*\r\n');
    assert.deepEqual(cli.findCli('agy', envWith({ PATH: path.join(home, 'apps') })), commandFor(exe));
  });

  test('npm 의 예전 래퍼(%~dp0)도 읽는다', () => {
    const js = put('npm/node_modules/@openai/codex/bin/codex.js');
    put('npm/codex.cmd', '@node  "%~dp0\\node_modules\\@openai\\codex\\bin\\codex.js" %*\r\n');
    assert.deepEqual(cli.findCli('codex', envWith({ PATH: path.join(home, 'npm') })), commandFor(js));
  });

  test('claude: npm 의 예전 판(cli.js)도 찾는다', () => {
    const js = putNpmShim('npm', 'claude', 'node_modules/@anthropic-ai/claude-code/cli.js');
    assert.deepEqual(cli.findCli('claude', envWith({ PATH: path.join(home, 'npm') })), commandFor(js));
  });

  test('채팅의 안내는 정해진 문구다', () => {
    const missing = Object.assign(new Error('spawn ENOENT'), { code: 'ENOENT' });
    assert.equal(cli.chatErrorMessage('claude', missing),
      'Claude CLI를 찾지 못했습니다. PowerShell에서 irm https://claude.ai/install.ps1 | iex 로 설치하고, claude 를 실행해 로그인한 뒤 다시 질문하세요. '
      + '이미 설치했다면 .env 의 CLAUDE_CLI_PATH 에 claude.exe 경로를 적고 서버를 다시 시작하세요.');
  });
});

describe('Windows 템플릿', () => {
  let composed; // 공유 파일까지 합친 템플릿을 조합마다 둔다
  before(async () => {
    composed = fs.mkdtempSync(path.join(os.tmpdir(), 'find-cli-composed-'));
    for (const combo of COMBOS) await composeTemplate(`windows/${combo}`, path.join(composed, combo));
  });
  after(() => fs.rmSync(composed, { recursive: true }));

  test('find-cli.ts 는 모든 템플릿에서 같다', () => {
    const contents = COMBOS.map((combo) => fs.readFileSync(path.join(composed, combo, 'scripts/find-cli.ts'), 'utf8').replaceAll('\r\n', '\n'));
    assert.equal(COMBOS.length, 15);
    assert.equal(new Set(contents).size, 1);
  });

  for (const combo of COMBOS) {
    test(`${combo}: CLI 를 find-cli.ts 로만 찾고, .env.example 에 경로 설정의 Windows 예시가 있다`, () => {
      const name = { claude: 'claude', codex: 'codex', gemini: 'agy' }[combo.split('-')[0]];
      const scripts = fs.readdirSync(path.join(composed, combo, 'scripts')).filter((file) => file.endsWith('.ts') && file !== 'find-cli.ts');
      for (const file of ['server.ts', ...scripts.map((script) => `scripts/${script}`)]) {
        const code = fs.readFileSync(path.join(composed, combo, file), 'utf8');
        assert.doesNotMatch(code, /where (claude|codex|agy)|process\.platform|function resolve\w*(Bin|Command)\b|spawn(Sync)?\(\s*'(claude|codex|agy)'/, file);
      }
      for (const file of ['server.ts', 'scripts/generate-schema.ts']) {
        assert.ok(fs.readFileSync(path.join(composed, combo, file), 'utf8').includes(`findCli('${name}')`), file);
      }
      const example = fs.readFileSync(path.join(composed, combo, '.env.example'), 'utf8');
      assert.match(example, new RegExp(`^# ${CLIS[name].variable}=C:\\\\.+\\\\${name}\\.exe\\r?$`, 'm'));
    });
  }
});
