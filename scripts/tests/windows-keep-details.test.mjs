// Windows Claude · Codex 앱에서 스키마를 다시 만들다 LLM 이 실패하거나 쓸 답을 주지 않으면, 있던 상세 파일이 남는지,
// 답에서 읽지 못한 상세 파일을 한 번 더 부탁하고 그래도 빠진 것을 알리는지 본다. CLI 와 DB 는 흉내다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-keep-details.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { COMBOS, callsOf, createProject, openFile, promptsOf, runScript, setUp, tearDown } from './windows-app.mjs';

const SKIP = process.platform !== 'win32' && 'Windows 의 CLI 실행 방법으로 시험한다';
const APPS = COMBOS.filter(({ provider }) => provider !== 'gemini');
const FULL = '\n1\n';
const CHOSEN = '\n3\nusers\n';
const BAD_END = '>>>END_FILE>>>'; // #75 에서 진짜 Claude 가 쓴 끝 표시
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

const withBadEnd = (answer) => answer.replaceAll('<<<END_FILE>>>', BAD_END);

/** 출력이 알려 준 명령, 메뉴, 이름대로 다시 돌린다. 이름이 다른 안내보다 뒤에 나와야 한다. */
function followGuide(app, project, output) {
  const [, names, choice] = output.match(/생성되지 않은 (?:테이블|컬렉션) \d+개: (.+)\r?\n.*npm\.cmd run schema.*"(\d)\) [^\n]*\s*$/) ?? assert.fail(output);
  return generateSchema(app, project, {}, `\n${choice}\n${names}\n`);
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
      const { code, output } = await generateSchema(app, project, { answer: REFUSAL });
      assert.equal(code, 1, output);
      assert.deepEqual(detailsOf(app, project), oldDetails(['dropped', 'users']));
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

  for (const app of APPS) {
    const { database, combo } = app;
    const folder = folderOf(database);
    const remade = (name) => ({ [name]: `# ${folder}/${name}.md\n` }); // 흉내 CLI 가 프롬프트를 보고 쓴 내용

    test(`${combo}: 끝 표시가 틀려 읽지 못한 것만 한 번 더 부탁해 모두 만든다`, async () => {
      const project = await createApp(app, 'bad-end', ['users', 'orders', 'items']);
      const first = `${answerFor(database, ['users'])}\n${withBadEnd(answerFor(database, ['orders', 'items']))}`;
      const { code, output } = await generateSchema(app, project, { answers: [first, answerFor(database, ['orders', 'items'])] });
      assert.equal(code, 0, output);
      assert.deepEqual(detailsOf(app, project), newDetails(['users', 'orders', 'items']));
      assert.doesNotMatch(output, /생성되지 않/);
      const again = promptsOf(project)[1];
      assert.ok(again.includes('] orders |') && again.includes(`<<<FILE ${folder}/items.md>>>`), again);
      assert.equal(again.includes('users'), false, again);
      assert.equal(callsOf(project).length, 3); // 배치, 다시 부탁, 목록
    });

    test(`${combo}: 두 번 모두 빠진 것은 마지막에 이름과 다시 만드는 방법을 알리고, 그대로 하면 만들어진다`, async () => {
      const project = await createApp(app, 'twice', ['users', 'orders']);
      const { code, output } = await generateSchema(app, project, { answers: [answerFor(database, ['users']), REFUSAL] });
      assert.equal(code, 0, output);
      assert.deepEqual(detailsOf(app, project), newDetails(['users']));
      await followGuide(app, project, output);
      assert.deepEqual(detailsOf(app, project), { ...newDetails(['users']), ...remade('orders') });
    });

    test(`${combo}: 묶음 하나를 끝내 못 읽어 옛 파일이 남아도, 안내대로 하면 새로 만든다`, async () => {
      const names = numbered(11);
      const project = await createApp(app, 'old-kept', names);
      const { code, output } = await generateSchema(app, project, { answers: [answerFor(database, names.slice(0, 10)), REFUSAL, REFUSAL] });
      assert.equal(code, 0, output);
      assert.deepEqual(detailsOf(app, project), { ...newDetails(names.slice(0, 10)), ...oldDetails(['t11']) });
      await followGuide(app, project, output);
      assert.deepEqual(detailsOf(app, project), { ...newDetails(names.slice(0, 10)), ...remade('t11') });
    });

    test(`${combo}: 모든 묶음이 두 번 빈 답이면 이유를 알리고 실패로 끝나며, 목록을 그대로 둔다`, async () => {
      const names = numbered(11);
      const project = await createApp(app, 'blank-twice', names);
      fs.writeFileSync(path.join(project, 'index.md'), '# 예전 목록\n');
      const { code, output } = await generateSchema(app, project, { answers: ['', '', '', ''] });
      assert.equal(code, 1, output);
      assert.match(output, /하나도 만들지 못했습니다.*빈 답/);
      assert.deepEqual(detailsOf(app, project), oldDetails(names));
      assert.equal(fs.readFileSync(path.join(project, 'index.md'), 'utf8'), '# 예전 목록\n');
      assert.equal(callsOf(project).length, 4);
    });

    test(`${combo}: 처음부터 바르게 답하면 묶음마다 한 번, 목록에 한 번만 부른다`, async () => {
      const project = await createApp(app, 'calls', numbered(11));
      const { code, output } = await generateSchema(app, project);
      assert.equal(code, 0, output);
      assert.equal(callsOf(project).length, 3);
    });
  }

  for (const app of APPS.filter(({ database }) => database === 'mysql')) {
    const { database, combo } = app;
    const both = answerFor(database, ['users', 'orders']);
    test(`${combo}: 묶음 전체의 끝 표시가 틀려도 모두 만든다`, async () => {
      const project = await createApp(app, 'all-bad-end', ['users', 'orders']);
      const { code, output } = await generateSchema(app, project, { answers: [withBadEnd(answerFor(database, ['users', 'orders']))] });
      assert.equal(code, 0, output);
      assert.deepEqual(detailsOf(app, project), { users: '# tables/users.md\n', orders: '# tables/orders.md\n' }, output);
    });

    const broken = {
      'cut-off': `${answerFor(database, ['users'])}\n<<<FILE tables/orders.md>>>\n# 새 or`,
      'no-end': both.replace('<<<END_FILE>>>\n', ''),
      'odd-start': both.replace('<<<END_FILE>>>\n<<<FILE ', `${BAD_END}\n>>>FILE `),
      'space-end': both.replace('<<<END_FILE>>>\n<<<FILE ', '<<<END FILE>>>\n<FILE '),
      'slash-end': both.replace('<<<END_FILE>>>\n<<<FILE ', '<<</FILE>>>\n### FILE '),
      'same-line-end': both.replace('\n<<<END_FILE>>>\n<<<FILE ', `${BAD_END}\n### FILE `),
      'word-order': both.replace('<<<END_FILE>>>\n<<<FILE ', '<<<FILE_END>>>\n<<<FILE_START '),
    };
    for (const [reason, answer] of Object.entries(broken)) {
      test(`${combo}: 끊기거나 다음 파일이 섞인 답(${reason})은 저장하지 않는다`, async () => {
        const project = await createApp(app, reason, ['users', 'orders', 'items']);
        const { output } = await generateSchema(app, project, { answers: [answerFor(database, ['items']), answer] });
        const { users, orders } = detailsOf(app, project);
        assert.ok([undefined, '# 새 users\n'].includes(users) && [undefined, '# 새 orders\n'].includes(orders), output);
        assert.match(output, /생성되지 않은 테이블 \d개: /);
      });
    }

    test(`${combo}: 본문에 FILE 로 시작하는 이름이 있는 온전한 답은 다시 부탁하지 않고 저장한다`, async () => {
      const project = await createApp(app, 'file-names', ['users']);
      const body = '# 새 users\n- USER_ID >> FILE_MASTER.USER_ID\n- USER_ID >> FILE.USER_ID';
      const { code, output } = await generateSchema(app, project, { answers: [`<<<FILE tables/users.md>>>\n${body}\n<<<END_FILE>>>`] });
      assert.equal(code, 0, output);
      assert.deepEqual(detailsOf(app, project), { users: `${body}\n` }, output);
      assert.equal(callsOf(project).length, 2);
    });

    test(`${combo}: 뒤 묶음에서 CLI 가 실패해도 앞 묶음에서 빠진 이름을 마지막에 알린다`, async () => {
      const names = numbered(11);
      const project = await createApp(app, 'batch-failed', names);
      const { code, output } = await generateSchema(app, project, { error: NOT_LOGGED_IN, okCalls: 2, answers: [answerFor(database, names.slice(1, 10)), ''] });
      assert.equal(code, 1, output);
      assert.match(output, /배치 2 오류[^]*앞 배치에서 생성되지 않은 테이블 1개: t01\. 배치 2부터는 끝내지 못했으니 .*npm\.cmd run schema.*\s*$/);
    });

    test(`${combo}: 다시 부탁하다 CLI 가 실패하면 바로 실패로 끝난다`, async () => {
      const project = await createApp(app, 'retry-failed', ['users', 'orders']);
      const { code, output } = await generateSchema(app, project, { error: NOT_LOGGED_IN, okCalls: 1, answers: [answerFor(database, ['users'])] });
      assert.equal(code, 1, output);
      assert.ok(output.includes('배치 1 오류') && output.includes(NOT_LOGGED_IN), output);
      assert.equal(callsOf(project).length, 2);
    });

    test(`${combo}: 답에 있지만 저장하지 못한 것은 다시 부탁하지 않고 마지막에 알린다`, async () => {
      const project = await createApp(app, 'not-asked', ['a:b', 'users']);
      const { code, output } = await generateSchema(app, project);
      assert.equal(code, 0, output);
      assert.match(output, /생성되지 않은 테이블 1개: a:b\r?\n.*\s*$/);
      assert.equal(callsOf(project).length, 2);
    });

    test(`${combo}: 목록 단계가 실패로 끝나도 빠진 이름을 마지막에 알린다`, async () => {
      const project = await createApp(app, 'index-failed', ['users', 'orders']);
      const { code, output } = await generateSchema(app, project, { error: NOT_LOGGED_IN, okCalls: 2, answers: [answerFor(database, ['users']), ''] });
      assert.equal(code, 1, output);
      assert.match(output, /최종 단계 오류[^]*생성되지 않은 테이블 1개: orders\r?\n.*\s*$/);
    });
  }
});
