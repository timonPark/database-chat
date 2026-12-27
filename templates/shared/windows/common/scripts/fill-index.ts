// index.md 와 매핑 파일은 LLM 이 만들어 테이블이 빠질 때가 있다. 채팅의 LLM 은 목록에 없으면 없는 테이블이라고 되물으므로 빠진 이름을 끝에 채운다.
import fs from 'fs';
import path from 'path';

export function fillMissingNames(file: string, names: string[]): void {
  if (!fs.existsSync(file)) return; // LLM 의 답에 파일이 빠졌다
  const text = fs.readFileSync(file, 'utf-8');
  const listed = new Set([...text.matchAll(/^\|\s*`([^`]+)`/gm)].map((row) => row[1].replace(/\s/g, ''))); // names 에는 공백이 없다
  const missing = names.filter((name) => !listed.has(name.replace(/\s/g, '')));
  if (missing.length === 0) return;
  const [head, line, blank] = file.endsWith('index.md')
    ? ['| 이름 | 설명 |', '|---|---|', '']
    : ['| 이름 | 자연어 키워드 | 주요 컬럼 | 설명 |', '|---|---|---|---|', ' | |'];
  const rows = missing.map((name) => `| \`${name}\` |${blank} (설명 없음) |`);
  fs.writeFileSync(file, `${text.trimEnd()}\n\n## 기타\n\n${[head, line, ...rows].join('\n')}\n`);
  console.log(`  ℹ  ${path.basename(file)} 에서 빠진 이름 ${missing.length}개를 채웠습니다: ${missing.join(', ')}`);
}
