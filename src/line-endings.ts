import { readdir, readFile, writeFile } from 'fs/promises';
import path from 'path';

const SCRIPT_LINE_ENDINGS = new Map<string, string>([['.bat', '\r\n'], ['.sh', '\n']]);

/**
 * 만든 프로젝트의 .bat 을 CRLF 로, .sh 를 LF 로 맞춘다.
 * Why (#73): cmd 는 LF 인 .bat 을 잘못 읽는다. 배포한 폴더의 git 설정에 따라 템플릿이 어느 줄 끝으로든 올 수 있다.
 */
export async function applyScriptLineEndings(projectDir: string): Promise<void> {
  for (const name of await readdir(projectDir, { recursive: true })) {
    const lineEnding = SCRIPT_LINE_ENDINGS.get(path.extname(name));
    if (!lineEnding) continue;
    const file = path.join(projectDir, name);
    await writeFile(file, (await readFile(file, 'utf-8')).replace(/\r?\n/g, lineEnding));
  }
}
