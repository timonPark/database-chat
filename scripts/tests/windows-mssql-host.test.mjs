// Windows MSSQL 앱이 DB_HOST 가 IP 주소일 때도 이름일 때도 접속하는지 본다. 템플릿이 적은 진짜 mssql 을 흉내 MSSQL 서버에 붙인다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-mssql-host.test.mjs
import assert from 'node:assert/strict';
import { exec, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { Duplex } from 'node:stream';
import { after, before, describe, test } from 'node:test';
import tls from 'node:tls';
import { promisify } from 'node:util';
import { COMBOS, createProject, envFileOf, envFor, setUp, startServer, tearDown } from './windows-app.mjs';

const SKIP = process.platform !== 'win32' && 'Windows 의 CLI 실행 방법으로 시험한다';
const TEMPLATES = path.resolve(import.meta.dirname, '../../templates/windows');
// 어느 조회에나 이 행 하나로 답한다. 스키마 추출과 ERD 생성이 읽는 열을 모두 담는다
const ROW = {
  table_name: 'dbo.users', row_count: 3, column_name: 'id', type_name: 'int', is_nullable: 0, is_pk: 1,
  child_table: 'dbo.orders', child_column: 'user_id', parent_table: 'dbo.users', parent_column: 'id',
};

// ── TDS: 머리 8바이트(종류, 끝 표시, 길이) 뒤에 내용이 온다 ──
const PRELOGIN = 0x12, LOGIN = 0x10, RPC = 0x03, REPLY = 0x04;
const bytes = (size, method, ...args) => { const buffer = Buffer.alloc(size); buffer[method](...args); return buffer; };
const u16 = (value) => bytes(2, 'writeUInt16LE', value);
const i32 = (value) => bytes(4, 'writeInt32LE', value);
const text = (value) => Buffer.from(value, 'utf16le');
const packet = (type, body) => Buffer.concat([Buffer.from([type, 1]), bytes(2, 'writeUInt16BE', body.length + 8), Buffer.alloc(4), body]);
const done = (token) => Buffer.concat([Buffer.from([token]), Buffer.alloc(12)]);

const PRELOGIN_REPLY = Buffer.from([0, 0, 11, 0, 6, 1, 0, 17, 0, 1, 0xff, 16, 0, 0, 0, 0, 0, 1]); // 버전 16, 암호화 켬
const LOGIN_REPLY = (() => {
  const body = Buffer.concat([Buffer.from([1, 0x74, 0, 0, 4, 4]), text('fake'), Buffer.from([16, 0, 0, 0])]);
  return Buffer.concat([Buffer.from([0xad]), u16(body.length), body, done(0xfd)]);
})();
const ROW_REPLY = Buffer.concat([
  Buffer.from([0x81]), u16(Object.keys(ROW).length),
  ...Object.entries(ROW).map(([name, value]) => Buffer.concat([
    Buffer.alloc(6), typeof value === 'number' ? Buffer.from([0x26, 4]) : Buffer.concat([Buffer.from([0xe7]), u16(200), Buffer.alloc(5)]),
    Buffer.from([name.length]), text(name),
  ])),
  Buffer.from([0xd1]),
  ...Object.values(ROW).map((value) => (typeof value === 'number' ? Buffer.concat([Buffer.from([4]), i32(value)]) : Buffer.concat([u16(value.length * 2), text(value)]))),
]);

function replyTo(type, body) {
  if (type === LOGIN) return LOGIN_REPLY;
  if (type === RPC) return Buffer.concat([ROW_REPLY, done(0xff), Buffer.from([0x79]), i32(0), done(0xfe)]);
  return body.includes(text('SELECT')) ? Buffer.concat([ROW_REPLY, done(0xfd)]) : done(0xfd); // 접속 직후의 SET 에는 행이 없다
}

// 끝 표시가 있는 패킷까지 모아 메시지 하나로 넘긴다
function messageReader(onMessage) {
  let buffer = Buffer.alloc(0), body = [];
  return (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 8 && buffer.length >= buffer.readUInt16BE(2)) {
      const length = buffer.readUInt16BE(2), type = buffer[0], last = buffer[1] & 1;
      body.push(buffer.subarray(8, length));
      buffer = buffer.subarray(length);
      if (last) { const message = Buffer.concat(body); body = []; onMessage(type, message); }
    }
  };
}

/** 한 접속의 TLS. SQL Server 처럼 악수는 PRELOGIN 패킷에 싸고, 끝나면 싸지 않고 주고받는다. */
function openTls(socket, secureContext) {
  let raw = false;
  const wire = new Duplex({
    read() {},
    write(chunk, _encoding, callback) { socket.write(raw ? chunk : packet(PRELOGIN, chunk), callback); },
  });
  const readHandshake = messageReader((_type, body) => wire.push(body));
  socket.on('data', (chunk) => {
    raw ||= chunk[0] !== PRELOGIN;
    if (raw) wire.push(chunk); else readHandshake(chunk);
  });
  return new tls.TLSSocket(wire, { isServer: true, secureContext });
}

/** serverNames 에 접속마다 받은 TLS 서버 이름(없으면 false)을 모은다. */
async function startFakeMssql(secureContext) {
  const serverNames = [];
  const server = net.createServer((socket) => {
    socket.on('error', () => {});
    socket.once('data', () => { // 첫 메시지는 PRELOGIN 이다
      const secure = openTls(socket, secureContext);
      secure.once('secure', () => serverNames.push(secure.servername));
      secure.on('data', messageReader((type, message) => secure.write(packet(REPLY, replyTo(type, message)))));
      secure.on('error', () => socket.destroy());
      socket.write(packet(REPLY, PRELOGIN_REPLY));
    });
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { port: server.address().port, serverNames, close: () => server.close() };
}

async function run(combo, project, script) {
  const child = spawn(process.execPath, ['--import', 'tsx', `scripts/${script}`], { cwd: project, env: envFor(combo, project, {}), windowsHide: true });
  child.stdin.end('\n\n');
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  const [code] = await once(child, 'close');
  assert.equal(code, 0, `${script}: ${output}`);
}

describe('MSSQL 접속 주소', { skip: SKIP, concurrency: 3 }, () => {
  before(() => setUp('windows-mssql-host'));
  after(tearDown);

  for (const { combo } of COMBOS.filter(({ database }) => database === 'mssql')) {
    test(combo, async (t) => {
      const project = await createProject(combo, 'host');
      fs.copyFileSync(path.join(TEMPLATES, combo, 'scripts/extract-schema.ts'), path.join(project, 'scripts/extract-schema.ts'));
      // 흉내 mssql 이 든 폴더 대신 앱의 package.json 대로 설치한다. selfsigned 는 흉내 서버의 인증서를 만든다
      fs.unlinkSync(path.join(project, 'node_modules'));
      await promisify(exec)('npm install selfsigned@2.4.1 --no-audit --no-fund --no-package-lock', { cwd: project, windowsHide: true });
      const pem = createRequire(path.join(project, 'server.ts'))('selfsigned').generate([{ name: 'commonName', value: 'fake' }], { keySize: 2048 });
      const mssql = await startFakeMssql(tls.createSecureContext({ key: pem.private, cert: pem.cert, maxVersion: 'TLSv1.2' }));
      t.after(mssql.close);

      for (const [host, serverName] of [['127.0.0.1', false], ['localhost', 'localhost']]) {
        await t.test(host, async () => {
          mssql.serverNames.length = 0;
          for (const file of ['cli.log.prompts', 'erd.mmd']) fs.rmSync(path.join(project, file), { force: true });
          fs.writeFileSync(path.join(project, '.env'), envFileOf('mssql').replace('127.0.0.1', host).replace('DB_PORT=1', `DB_PORT=${mssql.port}`));

          await run(combo, project, 'generate-schema.ts');
          assert.match(fs.readFileSync(path.join(project, 'cli.log.prompts'), 'utf8'), /\[TABLE\] dbo\.users \| 3건\\n {2}id: int NOT NULL PK/);

          await run(combo, project, 'generate-erd.ts');
          assert.match(fs.readFileSync(path.join(project, 'erd.mmd'), 'utf8'), /int id PK[^]*dbousers \|\|--o\{ dboorders/);

          const server = await startServer(combo, project);
          try {
            const response = await fetch(`${server.url}/db-query`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sql: 'SELECT * FROM dbo.users' }) });
            assert.deepEqual((await response.json()).data, [ROW]);
          } finally {
            await server.stop();
          }
          assert.deepEqual([...new Set(mssql.serverNames)], [serverName]);
        });
      }
    });
  }
});
