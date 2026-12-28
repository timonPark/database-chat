// Windows Claude · Codex 앱에서 스키마를 다시 만들다 LLM 이 실패하거나 쓸 답을 주지 않으면, 있던 상세 파일이 남는지 본다. CLI 와 DB 는 흉내다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-keep-details.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { COMBOS, callsOf, createProject, openFile, runScript, setUp, tearDown } from './windows-app.mjs';

const SKIP = process.platform !== 'win32' && 'Windows 의 CLI 실행 방법으로 시험한다';
const APPS = COMBOS.filter(({ provider }) => provider !== 'gemini');
const FULL = '\n1\n';
const CHOSEN = '\n3\nusers\n';
const NOT_LOGGED_IN = 'not logged in';
const REFUSAL = '죄송합니다. 도와드릴 수 없습니다.';

const folderOf = (database) => (database === 'mongodb' ? 'collections' : 'tables');
const numbered = (count) => Array.from({ length: count }, (_, index) => `t${String(index + 1).padStart(2, '0')}`);

/** DB 에는 names 가 있고, 그 상세 파일이 예전 내용으로 있는 앱을 만든다. : 가 든 이름은 Windows 의 파일 이름이 될 수 없어 파일이 없다. */
async function createApp({ database, combo }, name, names) {
  const project = await createProject(combo, name);
  const tag = database === 'mongodb' ? 'COLLECTION' : 'TABLE';
  const schema = names.map((entity) => `[${tag}] ${entity} | 1건\n- id: int`).join('\n');
  fs.writeFileSync(path.join(project, 'scripts/extract-schema.ts'), `console.log(${JSON.stringify(schema)});\n`);
  fs.writeFileSync(path.join(project, 'db-collections.json'), JSON.stringify(names.map((entity) => ({ name: entity, type: 'collection' }))));
  for (const entity of names.filter((name) => !name.includes(':'))) fs.writeFileSync(path.join(project, folderOf(database), `${entity}.md`), `# 예전 ${entity}\n`);
  return project;
}

const answerFor = (database, names) => names.map((name) => `<<<FILE ${folderOf(database)}/${name}.md>>>\n# 새 ${name}\n<<<END_FILE>>>`).join('\n');
const generateSchema = ({ combo }, project, reply, input = FULL) => runScript(combo, project, 'generate-schema.ts', reply, input);

/** 상세 파일의 이름과 내용 */
function detailsOf({ database }, project) {
  const folder = path.join(project, folderOf(database));
  const files = fs.readdirSync(folder).filter((file) => file.endsWith('.md'));
  return Object.fromEntries(files.map((file) => [path.basename(file, '.md'), fs.readFileSync(path.join(folder, file), 'utf8')]));
}

const oldDetails = (names) => Object.fromEntries(names.map((name) => [name, `# 예전 ${name}\n`]));
const newDetails = (names) => Object.fromEntries(names.map((name) => [name, `# 새 ${name}\n`]));

describe('Windows Claude · Codex 앱의 있던 상세 파일', { skip: SKIP, concurrency: 3 }, () => {
  before(() => setUp('windows-keep-details'));
  after(tearDown);

  for (const app of APPS) {
    const { database, combo } = app;
    test(`${combo}: LLM 호출이 실패하면 전체 업데이트도 직접 지정한 업데이트도 그대로 둔다`, async () => {
      const project = await createApp(app, 'failed', ['users', 'orders']);
      for (const input of [FULL, CHOSEN]) {
        const { code, output } = await generateSchema(app, project, { error: NOT_LOGGED_IN }, input);
        assert.equal(code, 1, output);
        assert.ok(output.includes('배치 1 오류') && output.includes(NOT_LOGGED_IN), output);
        assert.deepEqual(detailsOf(app, project), oldDetails(['users', 'orders']));
      }
      assert.equal(callsOf(project).length, 2);
    });

    test(`${combo}: 답에 쓸 파일이 하나도 없으면 그대로 두고 빠졌다고 알린다`, async () => {
      const project = await createApp(app, 'refused', ['users', 'orders']);
      const { output } = await generateSchema(app, project, { answer: REFUSAL });
      assert.deepEqual(detailsOf(app, project), oldDetails(['users', 'orders']));
      assert.match(output, /생성되지 않/);
    });

    test(`${combo}: 성공하면 옛 내용이 남지 않고, LLM 이 빠뜨린 것의 파일은 없다`, async () => {
      const project = await createApp(app, 'success', ['users', 'orders', 'skipped']);
      const { output } = await generateSchema(app, project, { answer: answerFor(database, ['users', 'orders']) });
      assert.deepEqual(detailsOf(app, project), newDetails(['users', 'orders']), output);
      assert.match(output, /skipped.*생성되지 않|생성되지 않.*skipped/);
    });
  }

  for (const app of APPS.filter(({ database }) => database === 'mysql')) {
    const { database, combo } = app;
    test(`${combo}: 두 번째 배치에서 실패하면 첫 배치만 새 파일이고 나머지는 옛 파일이다`, async () => {
      const names = numbered(21);
      const project = await createApp(app, 'batches', names);
      const { code, output } = await generateSchema(app, project, { error: NOT_LOGGED_IN, okCalls: 1, answer: answerFor(database, names) });
      assert.equal(code, 1, output);
      assert.ok(output.includes('배치 2 오류'), output);
      assert.deepEqual(detailsOf(app, project), { ...newDetails(names.slice(0, 10)), ...oldDetails(names.slice(10)) });
    });

    const unusable = { blank: ' ', unfinished: '<<<FILE tables/users.md>>>\n# 새 users', 'no-content': '<<<FILE tables/users.md>>>\n\n<<<END_FILE>>>' };
    for (const [reason, answer] of Object.entries(unusable)) {
      test(`${combo}: 쓸 수 없는 답(${reason})이면 그대로 둔다`, async () => {
        const project = await createApp(app, reason, ['users']);
        await generateSchema(app, project, { answer });
        assert.deepEqual(detailsOf(app, project), oldDetails(['users']));
      });
    }

    test(`${combo}: 대소문자만 다른 이름이 뒤 배치의 답에 빠져도, 앞 배치가 쓴 파일을 지우지 않는다`, async () => {
      const answered = ['Log', ...numbered(10)];
      const project = await createApp(app, 'same-file', [...answered.slice(0, 10), 'log', 't10']);
      const { output } = await generateSchema(app, project, { answer: answerFor(database, answered) });
      assert.deepEqual(detailsOf(app, project), newDetails(answered), output);
    });

    test(`${combo}: 답에 있는 것이 파일로 쓸 수 없는 이름뿐이면 그대로 둔다`, async () => {
      const project = await createApp(app, 'unwritable', ['a:b', 'users']);
      const { output } = await generateSchema(app, project, { answer: answerFor(database, ['a:b']) });
      assert.deepEqual(detailsOf(app, project), oldDetails(['users']), output);
      assert.match(output, /a:b\.md 저장 실패/);
    });

    test(`${combo}: 다른 프로그램이 연 파일이 있어도 나머지는 새로 쓰고, 못 쓴 것을 알린다`, async () => {
      const names = ['aaa', 'locked', 'zzz'];
      const project = await createApp(app, 'locked', names);
      const close = await openFile(path.join(project, 'tables/locked.md'));
      try {
        const { output } = await generateSchema(app, project, { answer: answerFor(database, names) });
        assert.deepEqual(detailsOf(app, project), { ...newDetails(['aaa', 'zzz']), ...oldDetails(['locked']) }, output);
        assert.match(output, /tables\/locked\.md 저장 실패/);
      } finally {
        await close();
      }
    });

    test(`${combo}: 지울 수는 없고 쓸 수는 있는 파일은 새로 쓴다`, async () => {
      const project = await createApp(app, 'undeletable', ['users']);
      const close = await openFile(path.join(project, 'tables/users.md'), 'ReadWrite');
      try {
        const { output } = await generateSchema(app, project, { answer: answerFor(database, ['users']) });
        assert.deepEqual(detailsOf(app, project), newDetails(['users']), output);
      } finally {
        await close();
      }
    });
  }

  for (const app of APPS.filter(({ database }) => database === 'mongodb')) {
    const { database, combo } = app;
    test(`${combo}: 옛 파일을 남겼으면 DB 에서 지운 컬렉션도 정리하지 않는다`, async () => {
      const project = await createApp(app, 'dropped', ['users']);
      fs.writeFileSync(path.join(project, 'collections/dropped.md'), '# 예전 dropped\n');
      const { output } = await generateSchema(app, project, { answer: REFUSAL });
      assert.deepEqual(detailsOf(app, project), oldDetails(['dropped', 'users']));
      assert.match(output, /지운 컬렉션.*남겨.*: users$/m);
    });

    test(`${combo}: 파일로 쓸 수 없는 이름의 컬렉션이 있으면 DB 에서 지운 컬렉션을 정리하지 않는다`, async () => {
      const project = await createApp(app, 'colon', ['a:b', 'users']);
      fs.writeFileSync(path.join(project, 'collections/dropped.md'), '# 예전 dropped\n');
      const { output } = await generateSchema(app, project, { answer: answerFor(database, ['a:b', 'users']) });
      assert.deepEqual(detailsOf(app, project), { ...oldDetails(['dropped']), ...newDetails(['users']) }, output);
      assert.match(output, /지운 컬렉션.*남겨.*: a:b$/m);
    });

    test(`${combo}: 지울 수는 없고 쓸 수는 있는 ERD 파일을 전처럼 새로 쓴다`, async () => {
      const project = await createApp(app, 'erd', ['users']);
      const file = path.join(project, 'erd.mmd');
      fs.writeFileSync(file, 'old');
      const close = await openFile(file, 'ReadWrite');
      try {
        const { output } = await runScript(combo, project, 'generate-erd.ts');
        assert.equal(fs.readFileSync(file, 'utf8'), 'erDiagram\n', output);
      } finally {
        await close();
      }
    });

    test(`${combo}: DB 에서 이름의 대소문자만 바뀌었으면 새 이름의 파일이 된다`, async () => {
      const project = await createApp(app, 'renamed', ['Users']);
      fs.renameSync(path.join(project, 'collections/Users.md'), path.join(project, 'collections/users.md'));
      await generateSchema(app, project, { answer: answerFor(database, ['Users']) });
      assert.deepEqual(detailsOf(app, project), newDetails(['Users']));
    });
  }

  for (const app of APPS.filter(({ provider }) => provider === 'codex')) {
    test(`${app.combo}: 안내대로 하면 옛 파일을 남긴 것도 다시 만든다`, async () => {
      const project = await createApp(app, 'retry', ['users']);
      const { output } = await generateSchema(app, project, { answer: REFUSAL });
      const choice = output.match(/다시 실행해 "(\d)\)/)?.[1];
      await generateSchema(app, project, { answer: answerFor(app.database, ['users']) }, `\n${choice}\nusers\n`);
      assert.deepEqual(detailsOf(app, project), newDetails(['users']), output);
    });
  }
});
