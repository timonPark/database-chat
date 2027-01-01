// claude 를 도구 없이 실행한다. 서버와 스키마 · ERD 스크립트가 함께 쓴다.
import { spawn } from 'child_process';
import fs from 'fs';
import { findCli, scriptErrorMessage } from './find-cli.js';

// 거부 규칙(.claude/settings.local.json)은 cat .env 처럼 적어 둔 모양만 막아 node 나 grep -r 로 .env 가 읽힌다.
// 그래서 내장 도구를 모두 끄고, 파일을 읽는 도구가 있을 수 있는 사용자의 MCP 서버도 쓰지 않는다.
export const CLAUDE_GUARD_ARGS: string[] = ['--tools', '', '--strict-mcp-config'];

// 옵션을 모르는 옛 CLI 는 실행을 거부한다. 옵션을 빼고 다시 실행하면 .env 가 읽히므로 업데이트를 안내한다.
export function outdatedMessage(output: string): string | undefined {
  const reason = output.match(/.*unknown option.*/)?.[0].trim();
  return reason && `Claude Code 가 .env 를 읽지 못하게 막는 옵션을 모릅니다. PowerShell에서 claude update 로 업데이트한 뒤 다시 시도하세요. (${reason})`;
}

function answerRules(files: string[]): string {
  return `

## 출력 형식

도구를 쓰거나 파일을 직접 만들지 말고, 아래 파일의 전체 내용을 표시 줄 사이에 그대로 출력하세요 (총 ${files.length}개).
표시 줄은 정확히 그대로 쓰고, 표시 바깥에는 아무것도 쓰지 마세요.

${files.map((file) => `<<<FILE ${file}>>>\n(${file} 전체 내용)\n<<<END_FILE>>>`).join('\n')}
`;
}

interface ClaudeEvent { type: string; message?: { content?: { type: string; text?: string }[] } }

function textsOf(line: string): string[] {
  try {
    const event = JSON.parse(line) as ClaudeEvent;
    if (event.type !== 'assistant') return [];
    return (event.message?.content ?? []).flatMap((block) => (block.type === 'text' ? [block.text ?? ''] : []));
  } catch { return []; } // JSON 이 아닌 줄
}

// 답이 출력 한도를 넘으면 Claude Code 가 이어서 답하게 하고, result 이벤트에는 마지막 조각만 남긴다. 그래서 조각을 모두 잇는다.
// 이어지는 조각이 앞의 줄부터 다시 쓰면 겹치는 줄은 앞 조각에서 버린다. 표의 한 줄이 끝난 곳에서 끊겼으면 줄을 바꿔 잇는다.
function answerOf(stream: string): string {
  return stream.split('\n').flatMap(textsOf).reduce((answer, text) => {
    const lineStarts = [0, ...[...answer.matchAll(/\n/g)].map((newline) => newline.index + 1)];
    const repeated = lineStarts.find((start) => text.startsWith(answer.slice(start)));
    if (repeated !== undefined) return answer.slice(0, repeated) + text;
    return answer + (/(?:^|\n)\|.*\|$/.test(answer) && text.startsWith('|') ? '\n' : '') + text;
  }, '');
}

// 모델이 내용을 ```markdown 펜스로 감싸도 벗겨낸다
function contentOf(answer: string, file: string): string | undefined {
  const begin = `<<<FILE ${file}>>>`;
  const start = answer.lastIndexOf(begin); // 답이 끊긴 뒤 그 파일을 처음부터 다시 쓸 수 있다
  const end = answer.indexOf('<<<END_FILE>>>', start);
  if (start === -1 || end === -1) return undefined;
  const text = answer.slice(start + begin.length, end).trim();
  if (/[<>]{3}\s*\/?(?:END[_ ])?FILE|^\s*[<>]{2}\s*\/?(?:END[_ ])?FILE\b/m.test(text)) return undefined; // 끝 표시가 빠지거나 틀려(>>>END_FILE>>>) 다음 파일까지 들어왔다
  if (text.startsWith('|')) return undefined; // 시작 표시만 다시 쓰고 표의 나머지를 이어 써서 앞부분이 없다
  return text.replace(/^```(?:markdown|md|mermaid)?\r?\n([\s\S]*)\n```$/, '$1').trim() || undefined;
}

function runClaude(model: string, prompt: string, env: NodeJS.ProcessEnv): Promise<string> {
  const claude = findCli('claude');
  const args = [...claude.prefixArgs, '-p', ...CLAUDE_GUARD_ARGS, '--output-format', 'stream-json', '--verbose', '--model', model];
  return new Promise<string>((resolve, reject) => {
    // 프로젝트 폴더에서 실행한다. 거부 규칙이 있어야 프롬프트에 든 @.env 가 붙지 않는다.
    const child = spawn(claude.cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], env, shell: false });
    let stream = '';
    let errors = '';
    child.stdout.setEncoding('utf-8').on('data', (data: string) => { stream += data; });
    child.stderr.setEncoding('utf-8').on('data', (data: string) => { errors += data; });
    child.on('error', (err: NodeJS.ErrnoException) => reject(new Error(scriptErrorMessage('claude', err))));
    child.on('close', (code: number | null) => {
      if (code === 0) resolve(answerOf(stream));
      else reject(new Error(outdatedMessage(errors) ?? `Claude CLI 종료 코드 ${code}\n${answerOf(stream)}\n${errors}`));
    });
    // 프롬프트는 stdin 으로 전달 — 인자로 넘기면 Windows 커맨드라인 길이 제한에 걸린다.
    child.stdin.on('error', () => { /* 옛 CLI 는 프롬프트를 읽기 전에 끝난다. 이유는 close 에서 알린다 */ });
    child.stdin.end(prompt);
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
    console.log(`      ⚠ ${file} 저장 실패: ${(err as Error).message}`);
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
  const answer = await runClaude(model, prompt + answerRules(files), env);
  const unread = files.filter((file) => !contentOf(answer, file));
  const written = files.filter((file) => writeAnswer(answer, file, removeOld));
  if (removeOld && written.length > 0) removeSkipped(unread); // 하나도 쓰지 못했으면(거절, 빈 답) 남긴다
  return { written, unread, answer };
}

/** claude 의 답을 받아 부탁한 파일(프로젝트 폴더 기준 상대 경로)만 쓴다. 쓴 파일과 답을 돌려준다. */
export async function writeFilesWithClaude(model: string, prompt: string, files: string[], env: NodeJS.ProcessEnv): Promise<Written> {
  return requestFiles(model, prompt, files, env, false);
}

/** 상세 파일을 새로 쓴다. 답에서 읽지 못한 것은 그것만 promptFor 로 다시 만든 프롬프트로 한 번 더 부탁한다. answer 는 마지막 답이다. */
export async function writeDetailsWithClaude(
  model: string, promptFor: (files: string[]) => string, files: string[], env: NodeJS.ProcessEnv,
): Promise<Written> {
  const first = await requestFiles(model, promptFor(files), files, env, true);
  if (first.unread.length === 0) return first;
  console.log(`      ⚠ 답에서 읽지 못한 파일 ${first.unread.length}개를 한 번 더 부탁합니다: ${first.unread.join(', ')}`);
  const second = await requestFiles(model, promptFor(first.unread), first.unread, env, true);
  return { ...second, written: [...first.written, ...second.written] };
}
