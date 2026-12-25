// 검사와 테스트가 CLI 와 똑같은 방법으로 템플릿을 합치게 한다. npm ci 뒤에 저장소 어디서든 돌린다.
//   node scripts/compose-template.mjs <mac|windows>/<llm>-<db> <폴더>   합친 템플릿을 폴더에 쓴다
//   node scripts/compose-template.mjs --users                           표준 입력에 적힌 파일을 쓰는 템플릿을 적는다
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tsImport } from 'tsx/esm/api';

const composer = await tsImport('../src/compose-template.ts', import.meta.url);

const partsOf = (template) => template.split(/[/-]/);

/** @param {string} template 예: mac/claude-mysql */
export function composeTemplate(template, targetDir) {
  return composer.composeTemplate(...partsOf(template), targetDir);
}

function templatesUsing(files) {
  const templates = ['mac', 'windows'].flatMap((os) =>
    fs.readdirSync(path.join(composer.TEMPLATES_DIR, os), { withFileTypes: true })
      .filter((entry) => entry.isDirectory()).map((entry) => `${os}/${entry.name}`));
  return templates.filter((template) => composer.templateLayers(...partsOf(template))
    .some((layer) => files.some((file) => file.startsWith(`templates/${layer}/`))));
}

async function main([template, targetDir]) {
  if (template !== '--users') return composeTemplate(template, targetDir);
  for (const user of templatesUsing(fs.readFileSync(0, 'utf8').split('\n'))) console.log(`templates/${user}`);
}

if (fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
