// LLM 이 목록에 스키마를 빼고 쓸 때가 있다(SalesLT.Product → Product). 그러면 채팅의 LLM 이 dbo.Product 를 지어내므로 DB 의 이름으로 바로잡는다.
import fs from 'fs';
import path from 'path';

const keyOf = (name: string): string => name.replace(/\s/g, '').toLowerCase();

/** names 는 DB 에서 추출한 이름(스키마.테이블)이다. 테이블 하나에만 맞는 줄만 바꾼다. */
export function restoreSchemaNames(file: string, names: string[]): void {
  if (!fs.existsSync(file)) return; // LLM 의 답에 파일이 빠졌다
  const tables = [...new Set(names)]; // 파티션을 나눈 테이블은 여러 번 추출된다
  const restored = new Set<string>();
  const text = fs.readFileSync(file, 'utf-8').replace(/^(\|\s*`)([^`]+)(?=`)/gm, (row, start: string, listed: string) => {
    if (tables.includes(listed)) return row;
    const matches = tables.filter((name) => keyOf(name.slice(name.indexOf('.') + 1)) === keyOf(listed));
    if (matches.length !== 1) return row;
    restored.add(matches[0]);
    return start + matches[0];
  });
  if (restored.size === 0) return;
  fs.writeFileSync(file, text);
  console.log(`  ℹ  ${path.basename(file)} 에서 스키마가 빠진 이름 ${restored.size}개를 바로잡았습니다: ${[...restored].join(', ')}`);
}
