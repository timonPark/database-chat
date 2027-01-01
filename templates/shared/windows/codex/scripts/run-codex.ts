// codex 를 .env 에 닿지 못하게 실행한다. 서버와 스키마 · ERD 스크립트가 함께 쓴다.
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { findCli, scriptErrorMessage } from './find-cli.js';

const DISABLED_TOOLS = [
  'shell_tool', 'view_image', 'apps', 'plugins', 'multi_agent', 'browser_use', 'computer_use',
  'image_generation', 'in_app_browser', 'tool_suggest', 'hooks', 'goals',
];

// --sandbox read-only 는 쓰기만 막는다. 셸이 남아 있으면 절대 경로의 .env 가 읽히므로 도구를 끄고,
// 사용자 설정의 MCP 서버로도 읽을 수 있어 그 설정을 읽지 않게 한다 (로그인은 유지된다).
export const CODEX_GUARD_ARGS: string[] = [
  '--sandbox', 'read-only',
  '--ignore-user-config',
  ...DISABLED_TOOLS.flatMap((tool) => ['--disable', tool]),
  '-c', 'web_search="disabled"',
];

// 옵션을 모르는 옛 CLI 는 실행을 거부한다. 옵션을 빼고 다시 실행하면 .env 가 읽히므로 업데이트를 안내한다.
export function outdatedMessage(output: string): string | undefined {
  const reason = output.match(/.*(?:unexpected argument|Unknown feature flag).*/)?.[0].trim();
  return reason && `Codex CLI 가 .env 를 읽지 못하게 막는 옵션을 모릅니다. PowerShell에서 codex update 로 업데이트한 뒤 다시 시도하세요. (${reason})`;
}

function answerRules(files: string[]): string {
  return `

## 출력 형식

도구를 쓰거나 파일을 직접 만들지 말고, 아래 파일의 전체 내용을 표시 줄 사이에 그대로 출력하세요 (총 ${files.length}개).
표시 줄은 정확히 그대로 쓰고, 표시 바깥에는 아무것도 쓰지 마세요.

${files.map((file) => `<<<FILE ${file}>>>\n(${file} 전체 내용)\n<<<END_FILE>>>`).join('\n')}
`;
}

// 모델이 내용을 ```markdown 펜스로 감싸도 벗겨낸다
function contentOf(answer: string, file: string): string | undefined {
  const begin = `<<<FILE ${file}>>>`;
  const start = answer.indexOf(begin);
  const end = answer.indexOf('<<<END_FILE>>>', start);
  if (start === -1 || end === -1) return undefined;
  const text = answer.slice(start + begin.length, end).trim();
  if (/[<>]{3}\s*\/?(?:END[_ ])?FILE|^\s*[<>]{2}\s*\/?(?:END[_ ])?FILE\b/m.test(text)) return undefined; // 끝 표시가 빠지거나 틀려(>>>END_FILE>>>) 다음 파일까지 들어왔다
  return text.replace(/^```(?:markdown|md|mermaid)?\r?\n([\s\S]*)\n```$/, '$1').trim() || undefined;
}

function runCodex(model: string, prompt: string, env: NodeJS.ProcessEnv): Promise<string> {
  const codex = findCli('codex');
  const workdir = fs.mkdtempSync(path.join(os.tmpdir(), 'dbchat-cli-'));
  const answerFile = `${workdir}.txt`;
  const args = [...codex.prefixArgs, 'exec', '--skip-git-repo-check', ...CODEX_GUARD_ARGS, '--output-last-message', answerFile, '--model', model];
  return new Promise<string>((resolve, reject) => {
    const child = spawn(codex.cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], env, cwd: workdir, shell: false });
    // Codex 는 프롬프트 에코 등 상세 로그를 많이 출력한다. 화면에는 내보내지 않고 실패 시에만 보여준다.
    let log = '';
    child.stdout.on('data', (data: Buffer) => { log += data; });
    child.stderr.on('data', (data: Buffer) => { log += data; });
    child.on('error', (err: NodeJS.ErrnoException) => reject(new Error(scriptErrorMessage('codex', err))));
    child.on('close', (code: number | null) => {
      if (code === 0 && fs.existsSync(answerFile)) resolve(fs.readFileSync(answerFile, 'utf-8'));
      else reject(new Error(outdatedMessage(log) ?? `Codex CLI 종료 코드 ${code}\n${log.slice(-2000)}`));
    });
    // 프롬프트는 stdin 으로 전달 — 인자로 넘기면 Windows 커맨드라인 길이 제한에 걸린다.
    child.stdin.on('error', () => { /* 옛 CLI 는 프롬프트를 읽기 전에 끝난다. 이유는 close 에서 알린다 */ });
    child.stdin.end(prompt);
  }).finally(() => {
    fs.rmSync(workdir, { recursive: true, force: true, maxRetries: 5 });
    fs.rmSync(answerFile, { force: true });
  });
}

// 이번 실행에서 쓴 파일을 모은다. 대소문자만 다른 테이블은 Windows 에서 같은 파일이라, 하나가 답에 빠졌다고 지우면 다른 것이 쓴 파일을 잃는다.
const writtenFiles = new Set<string>();

function removeOldFile(file: string): void {
  try {
    fs.rmSync(file, { force: true });
  } catch { /* 다른 프로그램이 연 파일은 지울 수 없다 */ }
}

function writeAnswer(answer: string, file: string, removeOld: boolean): boolean {
  const content = contentOf(answer, file);
  if (!content) return false;
  try {
    if (file.includes(':')) throw new Error('Windows 의 파일 이름에는 : 를 쓸 수 없습니다'); // 오류 없이 다른 파일의 숨은 스트림에 써진다
    if (removeOld) removeOldFile(file); // 그대로 덮어쓰면 대소문자만 바뀐 옛 이름이 남는다
    fs.writeFileSync(file, `${content}\n`, 'utf-8');
    writtenFiles.add(file.toLowerCase());
    return true;
  } catch (err) { // 이름에 / 나 ? 가 있어 Windows 의 파일 이름이 될 수 없는 테이블. 나머지는 계속 쓴다
    console.log(`  ⚠  ${file} 저장 실패: ${(err as Error).message}`);
    return false;
  }
}

// 답에 빠진 파일의 옛것을 지운다. 답에 있는데 저장하지 못한 파일은 남긴다.
function removeSkipped(unread: string[]): void {
  unread.filter((file) => !writtenFiles.has(file.toLowerCase())).forEach(removeOldFile);
}

/** unread 는 답에서 읽지 못한 파일이다. 읽었지만 저장하지 못한 파일은 written 에도 unread 에도 없다. */
interface Written { written: string[]; unread: string[]; answer: string }

// removeOld 면 옛 파일을 지우고 쓰며, 답에 빠진 파일의 옛것도 지운다.
async function requestFiles(model: string, prompt: string, files: string[], env: NodeJS.ProcessEnv, removeOld: boolean): Promise<Written> {
  const answer = await runCodex(model, prompt + answerRules(files), env);
  const unread = files.filter((file) => !contentOf(answer, file));
  const written = files.filter((file) => writeAnswer(answer, file, removeOld));
  if (removeOld && written.length > 0) removeSkipped(unread); // 하나도 쓰지 못했으면(거절, 빈 답) 남긴다
  return { written, unread, answer };
}

/** codex 의 답을 받아 부탁한 파일(프로젝트 폴더 기준 상대 경로)만 쓴다. 쓴 파일을 돌려준다. */
export async function writeFilesWithCodex(model: string, prompt: string, files: string[], env: NodeJS.ProcessEnv): Promise<string[]> {
  return (await requestFiles(model, prompt, files, env, false)).written;
}

/** 상세 파일을 새로 쓴다. 답에서 읽지 못한 것은 그것만 promptFor 로 다시 만든 프롬프트로 한 번 더 부탁한다. answer 는 마지막 답이다. */
export async function writeDetailsWithCodex(
  model: string, promptFor: (files: string[]) => string, files: string[], env: NodeJS.ProcessEnv,
): Promise<Written> {
  const first = await requestFiles(model, promptFor(files), files, env, true);
  if (first.unread.length === 0) return first;
  console.log(`  ⚠  답에서 읽지 못한 파일 ${first.unread.length}개를 한 번 더 부탁합니다: ${first.unread.join(', ')}`);
  const second = await requestFiles(model, promptFor(first.unread), first.unread, env, true);
  return { ...second, written: [...first.written, ...second.written] };
}
