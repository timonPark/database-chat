// Windows MSSQL 앱에서 LLM 이 테이블 목록에 스키마를 빼고 쓴 이름을 DB 의 이름으로 바로잡는지 본다. CLI 와 DB 는 흉내다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-mssql-index-names.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { callsOf, createProject, runScript, setUp, tearDown } from './windows-app.mjs';

const SKIP = process.platform !== 'win32' && 'Windows 의 CLI 실행 방법으로 시험한다';
const COMBOS = ['claude-mssql', 'codex-mssql', 'gemini-mssql'];

const indexOf = (names) => `# 목록\n\n| 테이블명 | 한글 설명 |\n|---|---|\n${names.map((name, index) => `| \`${name}\` | 설명 ${index} |`).join('\n')}\n`;
const mappingOf = (names) => `# 매핑\n\n| 테이블명 | 자연어 키워드 | 주요 컬럼 | 설명 |\n|---|---|---|---|\n${names.map((name, index) => `| \`${name}\` | 키워드 ${index} | \`Product\`, \`id\` | 설명 ${index} |`).join('\n')}\n`;

/** DB 에는 tables 가 있고 LLM 이 목록에 listed 로 적었을 때, 전체 업데이트 뒤의 두 파일과 출력 */
async function generate(combo, name, tables, listed) {
  const project = await createProject(combo, name);
  fs.writeFileSync(path.join(project, 'scripts/extract-schema.ts'), `console.log(${JSON.stringify(tables.map((table) => `[TABLE] ${table} | 1건\n- id: int`).join('\n'))});\n`);
  const details = tables.map((table) => [table.replaceAll(' ', ''), '# 상세\n']);
  const fileOf = ([file, content]) => `<<<FILE ${file}>>>\n${content}<<<END_FILE>>>`;
  const answers = combo.startsWith('gemini')
    ? [JSON.stringify({ tables: Object.fromEntries(details) }), JSON.stringify({ index: indexOf(listed), mapping: mappingOf(listed) })]
    : [details.map(([table, content]) => fileOf([`tables/${table}.md`, content])).join('\n'), [['index.md', indexOf(listed)], ['table-mapping.md', mappingOf(listed)]].map(fileOf).join('\n')];
  const { code, output } = await runScript(combo, project, 'generate-schema.ts', { answers }, '\n1\n');
  assert.equal(code, 0, output);
  assert.equal(callsOf(project).length, 2, output);
  const read = (file) => fs.readFileSync(path.join(project, file), 'utf8');
  return { index: read('index.md'), mapping: read('table-mapping.md'), output };
}

function assertListed({ index, mapping, output }, names) {
  assert.equal(index, indexOf(names), output);
  assert.equal(mapping, mappingOf(names), output);
}

describe('Windows MSSQL 앱의 테이블 목록에 적힌 이름', { skip: SKIP, concurrency: 3 }, () => {
  before(() => setUp('windows-mssql-index-names'));
  after(tearDown);

  for (const combo of COMBOS) {
    test(`${combo}: 스키마를 모두 빼고 써도 DB 의 이름이 되고 설명과 키워드가 남는다`, async () => {
      const tables = ['SalesLT.Product', 'SalesLT.Customer', 'dbo.ErrorLog', 'SalesLT.Order Details'];
      const result = await generate(combo, 'stripped', tables, ['Product', 'customer', 'ErrorLog', 'Order Details']);
      assertListed(result, tables);
      for (const file of ['index.md', 'table-mapping.md']) assert.ok(result.output.includes(`${file} 에서 스키마가 빠진 이름 4개를 바로잡았습니다: ${tables.join(', ')}`), result.output);
    });

    test(`${combo}: 스키마를 붙인 줄과 뺀 줄이 함께 있으면 둘 다 DB 의 이름이 된다`, async () => {
      const result = await generate(combo, 'mixed', ['SalesLT.Product', 'dbo.ErrorLog'], ['SalesLT.Product', 'Product', 'ErrorLog']);
      assertListed(result, ['SalesLT.Product', 'SalesLT.Product', 'dbo.ErrorLog']);
    });

    test(`${combo}: 여러 스키마에 있는 이름과 DB 에 없는 이름은 바꾸지 않는다`, async () => {
      const listed = ['Product', 'dbo.Customer', 'Unknown'];
      const { index, mapping, output } = await generate(combo, 'ambiguous', ['dbo.Product', 'SalesLT.Product', 'SalesLT.Customer'], listed);
      for (const [text, before] of [[index, indexOf(listed)], [mapping, mappingOf(listed)]]) {
        assert.ok(text.startsWith(before.trimEnd()), text);
        for (const name of ['dbo.Product', 'SalesLT.Product', 'SalesLT.Customer']) assert.match(text, new RegExp(`^\\| \`${name}\` \\|.*\\(설명 없음\\) \\|$`, 'm'));
      }
      assert.doesNotMatch(output, /바로잡았습니다/);
    });

    test(`${combo}: 추출에 여러 번 나온 테이블(파티션)도 바로잡는다`, async () => {
      const result = await generate(combo, 'partitioned', ['dbo.Orders', 'dbo.Orders'], ['Orders']);
      assertListed(result, ['dbo.Orders']);
    });

    test(`${combo}: 바르게 쓴 목록은 그대로다`, async () => {
      const tables = ['SalesLT.Product', 'dbo.ErrorLog', 'Foo.Bar', 'dbo.Foo.Bar'];
      const result = await generate(combo, 'correct', tables, tables);
      assertListed(result, tables);
      assert.doesNotMatch(result.output, /바로잡았습니다|빠진 이름/);
    });
  }
});
