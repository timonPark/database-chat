// LLM CLI 의 실행 파일을 찾는다: .env 의 경로 → PATH → 표준 설치 위치.
// spawn 은 shell:false 로 부른다. shell:true 는 인자를 이어 붙여 공백과 한글이 든 인자가 쪼개진다.
import fs from 'fs';
import path from 'path';
import { parse } from 'dotenv';

export type CliName = 'claude' | 'codex' | 'agy';
export interface CliCommand { cmd: string; prefixArgs: string[] }
interface CliInfo {
  label: string;
  pathVariable: string;
  install: string;
  wrapped: RegExp; // .cmd 래퍼가 실행하는 이 CLI 의 파일. 이름만 같은 다른 프로그램의 래퍼를 거른다
  locations: string[];
}

const WINGET = '%LOCALAPPDATA%\\Microsoft\\WinGet';
const CLIS: Record<CliName, CliInfo> = {
  claude: {
    label: 'Claude CLI',
    pathVariable: 'CLAUDE_CLI_PATH',
    install: 'irm https://claude.ai/install.ps1 | iex',
    wrapped: /\\claude[^\\]*\.exe$|\\claude-code\\cli\.js$/i,
    locations: [
      '%USERPROFILE%\\.local\\bin\\claude.exe',
      `${WINGET}\\Links\\claude.exe`,
      `${WINGET}\\Packages\\Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe\\claude.exe`,
      '%APPDATA%\\npm\\claude.cmd',
    ],
  },
  codex: {
    label: 'Codex CLI',
    pathVariable: 'CODEX_CLI_PATH',
    install: 'irm https://chatgpt.com/codex/install.ps1 | iex',
    wrapped: /\\codex[^\\]*\.(exe|js)$/i,
    locations: [
      '%LOCALAPPDATA%\\Programs\\OpenAI\\Codex\\bin\\codex.exe',
      `${WINGET}\\Links\\codex.exe`,
      `${WINGET}\\Packages\\OpenAI.Codex_Microsoft.Winget.Source_8wekyb3d8bbwe\\codex-x86_64-pc-windows-msvc.exe`,
      `${WINGET}\\Packages\\OpenAI.Codex_Microsoft.Winget.Source_8wekyb3d8bbwe\\codex-aarch64-pc-windows-msvc.exe`,
      '%APPDATA%\\npm\\codex.cmd',
    ],
  },
  agy: {
    label: 'Antigravity CLI(agy)',
    pathVariable: 'AGY_CLI_PATH',
    install: 'irm https://antigravity.google/cli/install.ps1 | iex',
    wrapped: /\\agy[^\\]*\.exe$/i,
    locations: [
      '%LOCALAPPDATA%\\agy\\bin\\agy.exe',
      `${WINGET}\\Links\\agy.exe`,
      `${WINGET}\\Packages\\Google.AntigravityCLI_Microsoft.Winget.Source_8wekyb3d8bbwe\\agy.exe`,
    ],
  },
};

const isFile = (file: string): boolean => {
  try { return fs.statSync(file).isFile(); } catch { return false; }
};

const expandVariables = (text: string, env: NodeJS.ProcessEnv): string =>
  text.replace(/%([^%]+)%/g, (whole: string, name: string) => env[name] ?? whole);

// npm 과 일부 설치 프로그램은 .cmd 래퍼를 만든다. shell:false 로는 실행할 수 없어, 래퍼가 %* 앞에 적은 실제 파일을 꺼낸다.
//   npm  : "%dp0%\node_modules\...\claude.exe" %*   또는   "%_prog%" "%dp0%\node_modules\...\codex.js" %*
//   agy  : @"%LOCALAPPDATA%\agy\bin\agy.exe" %*
function wrappedFile(wrapper: string, env: NodeJS.ProcessEnv): string {
  const written = fs.readFileSync(wrapper, 'utf-8').match(/"?([^"\r\n]+?\.(?:exe|[cm]?js))"?\s+%\*/i)?.[1] ?? '';
  const dir = path.dirname(wrapper);
  const target = written.replace(/^\s*@/, '').replace(/%~dp0|%dp0%/gi, () => `${dir}\\`);
  return path.resolve(dir, expandVariables(target, env));
}

function toCommand(file: string, env: NodeJS.ProcessEnv, wrapped = /./): CliCommand | undefined {
  if (!isFile(file)) return undefined;
  if (/\.exe$/i.test(file)) return { cmd: file, prefixArgs: [] };
  if (/\.[cm]?js$/i.test(file)) return { cmd: process.execPath, prefixArgs: [file] };
  if (/\.(cmd|bat)$/i.test(file)) {
    const target = wrappedFile(file, env);
    return wrapped.test(target) ? toCommand(target, env) : undefined;
  }
  return undefined;
}

// 스키마 스크립트는 DB 자격증명을 환경변수로 올리지 않으려고 dotenv/config 를 쓰지 않는다. 그래서 이 변수만 꺼내 읽는다.
function configuredPath(variable: string, env: NodeJS.ProcessEnv): string {
  const inFile = isFile('.env') ? parse(fs.readFileSync('.env'))[variable] : undefined;
  return (env[variable] ?? inFile ?? '').trim();
}

const filesOnPath = (name: CliName, env: NodeJS.ProcessEnv): string[] =>
  (env.PATH ?? '').split(';')
    .map((dir) => dir.replaceAll('"', '').trim())
    .filter(Boolean)
    .flatMap((dir) => [path.join(dir, `${name}.exe`), path.join(dir, `${name}.cmd`)]);

export function findCli(name: CliName, env: NodeJS.ProcessEnv = process.env): CliCommand {
  const { pathVariable, locations, wrapped } = CLIS[name];
  const configured = configuredPath(pathVariable, env);
  // 서버는 다른 폴더에서 CLI 를 실행하므로 상대 경로는 여기서 절대 경로로 바꾼다
  for (const file of configured ? [configured, `${configured}.exe`, `${configured}.cmd`] : []) {
    const command = toCommand(path.resolve(file), env);
    if (command) return command;
  }
  for (const file of [...filesOnPath(name, env), ...locations.map((location) => expandVariables(location, env))]) {
    const command = toCommand(file, env, wrapped);
    if (command) return command;
  }
  // 이름 그대로 실행하면 spawn 이 ENOENT 를 내고, 아래 안내가 나간다
  return { cmd: name, prefixArgs: [] };
}

function errorMessage(name: CliName, err: NodeJS.ErrnoException, retry: string, restart: string): string {
  if (err.code !== 'ENOENT') return err.message;
  const { label, install, pathVariable } = CLIS[name];
  return `${label}를 찾지 못했습니다. PowerShell에서 ${install} 로 설치하고, ${name} 를 실행해 로그인한 뒤 ${retry}. `
    + `이미 설치했다면 .env 의 ${pathVariable} 에 ${name}.exe 경로를 적고 ${restart}.`;
}

export const chatErrorMessage = (name: CliName, err: NodeJS.ErrnoException): string =>
  errorMessage(name, err, '다시 질문하세요', '서버를 다시 시작하세요');

export const scriptErrorMessage = (name: CliName, err: NodeJS.ErrnoException): string =>
  errorMessage(name, err, '다시 실행하세요', '다시 실행하세요');
