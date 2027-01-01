// Windows 의 자동 실행이 LLM CLI 를 확인한다. 만들어진 앱의 scripts/find-cli.ts 를 그대로 불러, 찾는 곳과 안내가 앱과 갈라지지 않게 한다.
import { spawnSync } from 'child_process';

interface FoundCli {
  cmd: string;
  prefixArgs: string[];
  notFoundMessage: string;
}

// 앱 폴더에서 실행한다: find-cli.ts 를 읽는 데 필요한 tsx 와 dotenv 가 앱에만 있다
const LOOKUP = `
import { findCli, scriptErrorMessage } from './scripts/find-cli.ts';
const name = process.argv[1];
const notFoundMessage = scriptErrorMessage(name, Object.assign(new Error(), { code: 'ENOENT' }));
console.log(JSON.stringify({ ...findCli(name), notFoundMessage }));
`;

function lookUpCli(targetDir: string, name: string): FoundCli {
  const { status, stdout } = spawnSync(
    process.execPath,
    ['--import', 'tsx', '--input-type=module', '--eval', LOOKUP, name],
    { cwd: targetDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
  );
  if (status !== 0) throw new Error('앱의 scripts/find-cli.ts 를 실행하지 못했습니다.');
  return JSON.parse(stdout) as FoundCli;
}

/** CLI 를 찾아 버전을 출력한다. 없거나 실행되지 않으면 알릴 문구를 담아 던진다. */
export function checkWindowsCli(targetDir: string, name: string): void {
  const { cmd, prefixArgs, notFoundMessage } = lookUpCli(targetDir, name);
  const { error, status } = spawnSync(cmd, [...prefixArgs, '--version'], { cwd: targetDir, stdio: ['ignore', 'inherit', 'inherit'] });
  if (error) throw (error as NodeJS.ErrnoException).code === 'ENOENT' ? new Error(notFoundMessage) : error;
  if (status !== 0) throw new Error(`${[cmd, ...prefixArgs].join(' ')} --version 이 실패했습니다 (종료 코드 ${status}).`);
}
