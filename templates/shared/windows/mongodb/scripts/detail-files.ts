// collections/ 의 상세 파일을 DB 의 컬렉션 이름과 견준다. generate-schema.ts 와 remove-dropped.ts 가 함께 쓴다.
import fs from 'fs';
import path from 'path';

export const ENTITY_DIR = 'collections';

export function detailNames(): string[] {
  return fs.readdirSync(ENTITY_DIR).filter((file) => file.endsWith('.md')).map((file) => path.basename(file, '.md'));
}

// 파일 이름은 컬렉션 이름과 다를 수 있다: generate-schema.ts 의 nameOf 는 공백을 빼고 | 앞까지만 쓰고,
// Gemini 앱은 / 를 _ 로 바꾸고, 사용자가 만든 파일에는 공백이 있을 수 있다. Windows 는 대소문자를 가리지 않는다.
export function fileKey(name: string): string {
  return name.split('|')[0].replace(/ /g, '').replace(/[/\\]/g, '_').toLowerCase();
}

/** names 가운데 상세 파일이 없는 것 */
export function withoutDetail(names: string[]): string[] {
  const existing = new Set(detailNames().map(fileKey));
  return names.filter((name) => !existing.has(fileKey(name)));
}
