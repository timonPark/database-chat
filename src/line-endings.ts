import { readdir, readFile, writeFile } from 'fs/promises';
import path from 'path';

export function toCrlf(text: string): string {
  return text.replace(/\r?\n/g, '\r\n');
}

export function toLf(text: string): string {
  return text.replace(/\r\n/g, '\n');
}

/**
 * 템플릿의 .bat 을 만든 프로젝트에 CRLF 로 쓴다.
 * Why (#73): cmd 는 LF 인 .bat 을 잘못 읽는데, 배포한 폴더의 git 설정에 따라 템플릿이 LF 로 올 수 있다.
 * 이미 있는 폴더에 만들 수도 있으므로 템플릿에 있는 이름만 다룬다.
 */
export async function writeTemplateBatFiles(templateDir: string, targetDir: string): Promise<void> {
  const batFiles = (await readdir(templateDir)).filter((name) => name.endsWith('.bat'));
  for (const name of batFiles) {
    await writeFile(path.join(targetDir, name), toCrlf(await readFile(path.join(templateDir, name), 'utf-8')));
  }
}
