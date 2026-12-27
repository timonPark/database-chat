// Windows 앱의 대화 기록, 엑셀 보관, 비즈니스 정의를 조합마다 한 번에 따라간다. CLI 와 DB 는 흉내다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-history.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { COMBOS, assertBlocked, callsOf, createProject, setUp, startServer, tearDown } from './windows-app.mjs';

const SKIP = process.platform !== 'win32' && 'Windows 의 CLI 실행 방법으로 시험한다';
const ROW = { name: '행에만-있는-값', note: '=1+1', detail: { tags: ['가', '나'] } };
const LONG = ['나'.repeat(40_000)]; // 엑셀의 한 칸 한도(32,767자)를 넘는다
const SECRETS = ['fake-secret', '127.0.0.1', 'probe'];
const DEFINITIONS = '# 비즈니스 정의\n\n### 매출\n취소를 뺀 합계\n';

const queryOf = (database, extra = {}) => JSON.stringify(database === 'mongodb'
  ? { kind: 'query', collection: 'users', filter: {}, limit: 5, ...extra }
  : { kind: 'sql', sql: 'SELECT name, note FROM users', ...extra });

function clientOf(server, project) {
  const call = async (method, url, body) => {
    const response = await fetch(server.url + url, { method, headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
    const text = await response.text();
    return { status: response.status, body: text && JSON.parse(text) };
  };
  const chat = async (answer, body) => {
    fs.writeFileSync(path.join(project, 'cli.log.answer'), answer);
    const response = await fetch(`${server.url}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return (await response.text()).split('\n').filter((line) => line.startsWith('data: {')).map((line) => JSON.parse(line.slice(6)));
  };
  return { call, chat };
}

const eventOf = (events, type) => events.find((event) => event.type === type)?.data;
const promptsOf = (project) => fs.readFileSync(path.join(project, 'cli.log.prompts'), 'utf8').trim().split('\n').map((line) => JSON.parse(line));

// Excel 처럼 다른 프로그램이 파일을 열어 둔 상태를 만든다
async function openFile(file) {
  const holder = spawn('powershell', ['-NoProfile', '-Command', `$ErrorActionPreference = 'Stop'; $f = [IO.File]::Open('${file}', 'Open', 'Read', 'Read'); 'open'; [Console]::In.ReadLine()`], { windowsHide: true });
  let error = '';
  holder.stderr.on('data', (chunk) => { error += chunk; });
  await Promise.race([once(holder.stdout, 'data'), once(holder, 'exit').then(() => assert.fail(`파일을 열지 못했다: ${error}`))]);
  return async () => { if (holder.exitCode !== null) return; holder.stdin.end('\n'); await once(holder, 'exit'); };
}

// 이름 짓기는 답을 다 보낸 뒤에 돈다
async function waitFor(check) {
  for (let i = 0; i < 100; i++) {
    const value = await check();
    if (value) return value;
    await new Promise((resolve) => { setTimeout(resolve, 100); });
  }
  throw new Error('10초 안에 되지 않았다');
}

describe('대화 기록, 엑셀, 비즈니스 정의', { skip: SKIP, concurrency: 3 }, () => {
  before(() => setUp('windows-history'));
  after(tearDown);

  for (const { provider, database, combo } of COMBOS) {
    test(combo, async () => {
      const project = await createProject(combo, 'history');
      const rowsFile = path.join(project, 'rows.json');
      const entities = database === 'mongodb' ? 'collections' : 'tables';
      fs.writeFileSync(rowsFile, JSON.stringify([ROW, { name: '긴 칸', detail: LONG }]));
      fs.writeFileSync(path.join(project, entities, 'users.md'), '# 사용자\n');
      fs.writeFileSync(path.join(project, entities, 'SalesLT.Product.md'), '# 제품\n');
      let server = await startServer(combo, project);
      try {
        let { call, chat } = clientOf(server, project);
        assert.deepEqual((await call('GET', '/sessions')).body, []);
        const { status, body: { id: sessionId } } = await call('POST', '/sessions', { firstQuery: '사용자 보여줘' });
        assert.equal(status, 201);

        // 첫 질문: 결과를 저장하고 이름을 짓는다
        const first = await chat(queryOf(database), { message: '사용자 보여줘', requestId: 'r1', sessionId });
        assert.equal(eventOf(first, 'result-data').data[0].name, ROW.name);
        assert.ok(eventOf(first, 'assistant-saved').messageId);
        await waitFor(async () => (await call('GET', '/sessions')).body[0].title === '가짜가 지은 이름');
        assert.ok(promptsOf(project).every((prompt) => !prompt.includes('[비즈니스 정의: ')));

        // 이어지는 질문: 메타만 보내고 행은 보내지 않는다. 정의는 재시작 없이 읽고, 지어낸 이름은 버린다
        fs.writeFileSync(path.join(project, 'definitions.md'), DEFINITIONS);
        const second = await chat(queryOf(database, { applied: ['매출', '지어낸 정의'] }), { message: `방금 결과에서 이름만 ${'a'.repeat(40_000)}`, requestId: 'r2', sessionId });
        assert.deepEqual(eventOf(second, 'query').requestBody.applied, ['매출']);
        const prompt = promptsOf(project).at(-1);
        for (const text of ['[최근 대화 기록]', 'User: 사용자 보여줘', 'Query: {', `Result: ${database === 'mongodb' ? 1 : 2} rows`, '취소를 뺀 합계', '방금 결과에서 이름만']) assert.ok(prompt.includes(text), text);

        // 되묻기: 쿼리도 결과도 없이 글만 저장한다
        const clarify = await chat('{"kind":"clarify","message":"날씨는 없습니다"}', { message: '날씨', sessionId });
        assert.equal(clarify.find((event) => event.type === 'result').message, '날씨는 없습니다');

        // 서버를 다시 켜도 그대로 있다
        const saved = (await call('GET', `/sessions/${sessionId}/messages`)).body;
        await server.stop();
        server = await startServer(combo, project);
        ({ call, chat } = clientOf(server, project));
        const messages = (await call('GET', `/sessions/${sessionId}/messages`)).body;
        assert.deepEqual(messages, saved);
        assert.deepEqual(messages.map(({ role }) => role), ['user', 'assistant', 'user', 'assistant', 'user', 'assistant']);
        assert.equal(messages[1].attachments.data[0].name, ROW.name);
        assert.ok(messages[1].attachments.progressLog.length > 0);
        assert.deepEqual([messages[5].text, messages[5].attachments], ['날씨는 없습니다', null]);

        // 엑셀: 서버가 만들어 두고 다시 준다. 없는 파일은 404 와 함께 기록도 지운다
        await chat(queryOf(database), { message: '사용자 보여줘', requestId: 'r3', sessionId });
        const exported = (await call('POST', '/db-export', { requestId: 'r3', sessionId, messageId: messages[1].id })).body;
        const file = path.join(project, 'data/exports', sessionId, exported.fileName);
        const downloaded = Buffer.from(await (await fetch(server.url + exported.downloadUrl)).arrayBuffer());
        assert.deepEqual(downloaded, fs.readFileSync(file));
        const { read, utils } = createRequire(path.join(project, 'server.ts'))('xlsx');
        const book = read(downloaded);
        assert.deepEqual(book.SheetNames, ['조회결과']);
        const [row, long] = utils.sheet_to_json(book.Sheets['조회결과']);
        assert.ok(long.detail.startsWith('["나나') && long.detail.endsWith('…(잘림)'), long.detail.slice(-20));
        assert.deepEqual([row], [{ name: ROW.name, note: "'=1+1", detail: '{"tags":["가","나"]}' }]);
        fs.rmSync(file);
        assert.equal((await call('GET', exported.downloadUrl)).status, 404);
        assert.deepEqual((await call('GET', `/sessions/${sessionId}/exports`)).body, []);

        // 10MB 를 넘는 결과는 엑셀로 넘긴다
        fs.writeFileSync(rowsFile, JSON.stringify(Array.from({ length: 120 }, () => ({ name: 'x', note: '가'.repeat(30_000) }))));
        const large = await chat(queryOf(database), { message: '큰 결과', sessionId });
        const { exportId } = eventOf(large, 'export-promoted') ?? assert.fail(JSON.stringify(large.map(({ type }) => type)));
        const { attachments } = (await call('GET', `/sessions/${sessionId}/messages`)).body.at(-1);
        assert.deepEqual([attachments.type, attachments.exportId, attachments.data], ['table-ref', exportId, undefined]);

        // 테이블 상세
        assert.deepEqual((await call('GET', '/meta/table/users')).body, { content: '# 사용자\n' });
        assert.deepEqual((await call('GET', '/meta/table/SalesLT.Product')).body, { content: '# 제품\n' }); // MSSQL 의 이름에는 점이 있다
        assert.equal((await call('GET', '/meta/table/none')).status, 404);
        assert.equal((await call('GET', '/meta/table/..%5C.env')).status, 400);

        // 이름을 바꾸고 지운다
        assert.equal((await call('PATCH', `/sessions/${sessionId}`, { title: '새 이름' })).status, 204);
        assert.equal((await call('GET', '/sessions')).body[0].title, '새 이름');
        assert.equal((await call('DELETE', `/sessions/${sessionId}`)).status, 204);
        assert.deepEqual((await call('GET', '/sessions')).body, []);
        assert.equal(fs.existsSync(path.dirname(file)), false);

        // 이름 짓기까지 모두 막는 인자로 불렀고, LLM 에 간 글에 행과 접속 정보가 없다
        assert.equal(callsOf(project).length, 6);
        assertBlocked(provider, project);
        for (const text of promptsOf(project)) for (const hidden of [ROW.name, ...SECRETS]) assert.equal(text.includes(hidden), false, hidden);
      } finally {
        await server.stop();
      }
    });

    test(`${combo}: 엑셀 파일이 열려 있어도 지우고 다시 시작한다`, async () => {
      const project = await createProject(combo, 'locked');
      let server = await startServer(combo, project);
      let close;
      try {
        fs.writeFileSync(path.join(project, 'rows.json'), JSON.stringify([ROW]));
        const { call, chat } = clientOf(server, project);
        const { body: { id } } = await call('POST', '/sessions', { firstQuery: '열린 파일' });
        await chat(queryOf(database), { message: '열린 파일', requestId: 'r1', sessionId: id });
        const { body: { fileName } } = await call('POST', '/db-export', { requestId: 'r1', sessionId: id });
        const file = path.join(project, 'data/exports', id, fileName);
        close = await openFile(file);
        const [other, own] = ['ffffffff-ffff-4fff-8fff-ffffffffffff', '내 보고서'].map((name) => path.join(project, 'data/exports', name, 'a.txt'));
        for (const name of [other, own]) {
          fs.mkdirSync(path.dirname(name));
          fs.writeFileSync(name, 'x');
        }
        assert.equal((await call('DELETE', `/sessions/${id}`)).status, 204);
        for (const left of [true, false]) { // 열린 채 다시 켜고, 닫은 뒤 다시 켠다
          await server.stop();
          server = await startServer(combo, project);
          assert.deepEqual((await clientOf(server, project).call('GET', '/sessions')).body, []);
          await waitFor(() => fs.existsSync(path.dirname(file)) === left); // 폴더에는 Session 제목이 든 파일도 있다
          await waitFor(() => !fs.existsSync(path.dirname(other))); // 열린 파일이 다른 폴더의 정리를 막지 않는다
          assert.equal(fs.existsSync(own), true); // 사용자가 둔 것은 지우지 않는다
          if (left) await close();
        }
      } finally {
        await server.stop();
        await close?.();
      }
    });
  }
});
