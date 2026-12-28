// agy 를 .env 에 닿지 못하게 실행한다. 서버와 스키마 · ERD 스크립트가 함께 쓴다.
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { findCli, scriptErrorMessage } from './find-cli.js';

const DENIED_TOOLS = ['read_file(*)', 'write_file(*)', 'command(*)', 'read_url(*)', 'execute_url(*)', 'download_url(*)', 'mcp(*)'];

// --sandbox 는 셸만 제한해서 파일 보기 도구로 절대 경로의 .env 가 읽힌다. 그래서 도구를 모두 거부한다.
// 도구를 자동 승인하는 --dangerously-skip-permissions 는 넣지 않는다.
export const AGY_GUARD_ARGS: string[] = ['--sandbox', '--settings', JSON.stringify({ permissions: { deny: DENIED_TOOLS } })];

// 채팅의 프롬프트는 stdin 으로 넘긴다. 정의와 최근 대화가 붙으면 인자로는 Windows 커맨드라인 길이 제한에 걸린다.
export const AGY_STDIN_ARGS: string[] = ['-p', '', '--input-format', 'stream-json'];

export function agyStdinMessage(prompt: string): string {
  return `${JSON.stringify({ event: 'user', message: { role: 'user', content: prompt } })}\n`;
}

// 사용자가 고칠 수 있는 agy 의 오류를 고치는 방법으로 바꾼다.
export function knownErrorMessage(output: string): string | undefined {
  const model = output.match(/invalid model selection \(--model "([^"]*)"/)?.[1];
  if (model) return `Antigravity CLI(agy) 의 모델 목록에 ${model} 이(가) 없습니다. PowerShell에서 agy models 로 쓸 수 있는 모델을 확인하고, .env 의 GEMINI_MODEL 을 고친 뒤 다시 실행하세요.`;
  // 옵션을 모르는 옛 CLI 는 실행을 거부한다. 옵션을 빼고 다시 실행하면 .env 가 읽히므로 업데이트를 안내한다.
  const reason = output.match(/.*provided but not defined.*/)?.[0].trim();
  return reason && `Antigravity CLI(agy) 가 .env 를 읽지 못하게 막는 옵션을 모릅니다. PowerShell에서 agy update 로 업데이트한 뒤 다시 시도하세요. (${reason})`;
}

/** agy 의 응답 텍스트를 돌려준다. 파일은 부른 쪽이 쓴다. */
export function runAgy(model: string, prompt: string, printTimeout: string, env: NodeJS.ProcessEnv): string {
  const agy = findCli('agy');
  const workdir = fs.mkdtempSync(path.join(os.tmpdir(), 'dbchat-cli-'));
  const result = spawnSync(
    agy.cmd,
    [...agy.prefixArgs, '-p', prompt, ...AGY_GUARD_ARGS, '--output-format', 'text', '--model', model, '--print-timeout', printTimeout],
    { encoding: 'utf-8', maxBuffer: 256 * 1024 * 1024, env, cwd: workdir, shell: false }
  );
  fs.rmSync(workdir, { recursive: true, force: true, maxRetries: 5 });
  if (result.error) throw new Error(scriptErrorMessage('agy', result.error));
  if (result.status !== 0) {
    throw new Error(knownErrorMessage(result.stderr) ?? `agy CLI 종료 코드 ${result.status}\n${(result.stderr || result.stdout).slice(-2000)}`);
  }
  return result.stdout;
}
