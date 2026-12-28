// Windows MongoDB 앱에서 스키마를 다시 만들 때, DB 에서 지운 컬렉션의 상세 파일을 언제 지우고 언제 두는지 본다. CLI 와 DB 는 흉내다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-dropped-collections.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { PROVIDERS, createProject, envFor, openFile, setUp, startServer, tearDown } from './windows-app.mjs';

const SKIP = process.platform !== 'win32' && 'Windows 의 CLI 실행 방법으로 시험한다';
const FULL = '\n1\n';
const ONLY_MISSING = '\n2\n';
const CHOSEN = '\n3\nusers\n';
const collection = (name) => ({ name, type: 'collection' });

/** DB 에는 dbCollections 만 있고 상세 파일은 files 가 있는 앱을 만든다. 스키마 추출은 앱이 받는 진짜 스크립트로 한다. */
async function createApp(provider, name, dbCollections, files) {
  const project = await createProject(`${provider}-mongodb`, name);
  fs.copyFileSync('seeds/mongodb/extract-schema.ts', path.join(project, 'scripts/extract-schema.ts'));
  fs.writeFileSync(path.join(project, 'db-collections.json'), JSON.stringify(dbCollections));
  for (const file of files) fs.writeFileSync(path.join(project, 'collections', `${file}.md`), `# 예전 ${file}\n`);
  return project;
}

const answerFor = (provider, names) => (provider === 'gemini'
  ? JSON.stringify({ collections: Object.fromEntries(names.map((name) => [name, `# 새 ${name}`])) })
  : names.map((name) => `<<<FILE collections/${name}.md>>>\n# 새 ${name}\n<<<END_FILE>>>`).join('\n'));

function generateSchema(provider, project, input, reply) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/generate-schema.ts'], { cwd: project, env: envFor(`${provider}-mongodb`, project, reply), windowsHide: true });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk; });
    child.on('close', (code) => resolve({ code, output }));
    child.stdin.end(input);
  });
}

const detailsOf = (project) => fs.readdirSync(path.join(project, 'collections')).filter((file) => file.endsWith('.md')).sort();
const readApp = (project, file) => fs.readFileSync(path.join(project, file), 'utf8');

async function tableInfoOf(provider, project) {
  const server = await startServer(`${provider}-mongodb`, project);
  try {
    return await (await fetch(`${server.url}/meta/table-info`)).text();
  } finally {
    await server.stop();
  }
}

describe('DB 에서 지운 컬렉션', { skip: SKIP, concurrency: 3 }, () => {
  before(() => setUp('windows-dropped-collections'));
  after(tearDown);

  for (const provider of Object.keys(PROVIDERS)) {
    test(`${provider}: 전부 다시 만들면 상세 파일, 목록, 매핑, 화면에서 없어지고 이름이 나온다`, async () => {
      const project = await createApp(provider, 'full', [collection('users')], ['users', 'dropped']);
      const { code, output } = await generateSchema(provider, project, FULL, { answer: answerFor(provider, ['users']) });
      assert.equal(code, 0, output);
      assert.deepEqual(detailsOf(project), ['users.md']);
      for (const file of ['index.md', 'collection-mapping.md']) {
        assert.match(readApp(project, file), /`users`/);
        assert.equal(readApp(project, file).includes('dropped'), false, file);
      }
      assert.match(output, /삭제.*: dropped$/m);
      assert.equal((await tableInfoOf(provider, project)).includes('dropped'), false);
    });

    test(`${provider}: DB 에 있는 뷰와 대소문자만 다른 파일은 지우지 않는다`, async () => {
      const project = await createApp(provider, 'kept', [collection('Users'), { name: 'big_orders', type: 'view' }], ['big_orders', 'dropped']);
      const { output } = await generateSchema(provider, project, FULL, { answer: answerFor(provider, [provider === 'gemini' ? 'users' : 'Users']) });
      assert.deepEqual(detailsOf(project).map((file) => file.toLowerCase()).sort(), ['big_orders.md', 'users.md'], output);
    });

    test(`${provider}: 이름에 공백, |, / 가 있어도 DB 에 있으면 두고, 지운 컬렉션만 지운다`, async () => {
      // Gemini 앱은 LLM 이 답한 이름으로 파일을 쓴다. 나머지는 / 가 든 이름의 파일을 만들지 못한다
      const [names, answered] = provider === 'gemini' ? [['my coll', 'a|b', 'x/y'], ['my coll', 'a', 'x/y']] : [['my coll', 'a|b'], ['mycoll', 'a']];
      const project = await createApp(provider, 'odd-names', [...names.map(collection), { name: 'big orders', type: 'view' }], ['big orders', 'dropped']);
      const { output } = await generateSchema(provider, project, FULL, { answer: answerFor(provider, answered) });
      assert.deepEqual(detailsOf(project), provider === 'gemini' ? ['a.md', 'big orders.md', 'my coll.md', 'x_y.md'] : ['a.md', 'big orders.md', 'mycoll.md'], output);
    });

    test(`${provider}: 지우지 못한 파일이 있어도 나머지를 지우고 둘 다 알린다`, async () => {
      const project = await createApp(provider, 'locked', [collection('users')], ['aaa', 'locked', 'zzz']);
      const close = await openFile(path.join(project, 'collections/locked.md'));
      try {
        const { output } = await generateSchema(provider, project, FULL, { answer: answerFor(provider, ['users']) });
        assert.deepEqual(detailsOf(project), ['locked.md', 'users.md'], output);
        assert.match(output, /삭제.*: aaa, zzz$/m);
        assert.match(output, /지우지 못했습니다: locked/);
      } finally {
        await close();
      }
      fs.writeFileSync(path.join(project, 'scripts/remove-dropped.ts'), 'process.exit(1);\n'); // DB 를 읽지 못했다
      const { output } = await generateSchema(provider, project, FULL, { answer: answerFor(provider, ['users']) });
      assert.match(output, /지운 컬렉션을 정리하지 못했습니다/);
    });

    test(`${provider}: 빠진 것만, 고른 것만 만들면 다른 파일은 그대로다`, async () => {
      const project = await createApp(provider, 'partial', [collection('users'), collection('orders')], ['users', 'dropped']);
      await generateSchema(provider, project, ONLY_MISSING, { answer: answerFor(provider, ['orders']) });
      assert.deepEqual(detailsOf(project), ['dropped.md', 'orders.md', 'users.md']);
      assert.equal(readApp(project, 'collections/users.md'), '# 예전 users\n');
      await generateSchema(provider, project, CHOSEN, { answer: answerFor(provider, ['users']) });
      assert.deepEqual(detailsOf(project), ['dropped.md', 'orders.md', 'users.md']);
      assert.match(readApp(project, 'collections/users.md'), /^# 새 users/);
      assert.equal(readApp(project, 'collections/dropped.md'), '# 예전 dropped\n');
    });

    test(`${provider}: LLM 호출이 실패하거나 상세 파일이 빠지면 지우지 않는다`, async () => {
      const project = await createApp(provider, 'failed', [collection('users'), collection('orders')], ['dropped']);
      const failed = await generateSchema(provider, project, FULL, { error: 'not logged in' });
      assert.equal(failed.code, 1, failed.output);
      assert.deepEqual(detailsOf(project), ['dropped.md']);
      const incomplete = await generateSchema(provider, project, FULL, { answer: answerFor(provider, ['users']) });
      assert.deepEqual(detailsOf(project), ['dropped.md', 'users.md']);
      assert.match(incomplete.output, /지운 컬렉션.*남겨.*: orders$/m);
    });

    test(`${provider}: 컬렉션을 하나도 읽지 못하면 지우지 않는다`, async () => {
      const project = await createApp(provider, 'empty', [{ name: 'big_orders', type: 'view' }], ['users', 'dropped']);
      await generateSchema(provider, project, FULL, { answer: answerFor(provider, []) });
      assert.deepEqual(detailsOf(project), ['dropped.md', 'users.md']);
    });
  }
});
