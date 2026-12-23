// 스크립트의 줄 끝을 본다: git 이 풀어 놓는 방식과, 스캐폴더가 만든 프로젝트.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --import tsx --test scripts/tests/line-endings.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function checkoutEol(file) {
  return execFileSync('git', ['check-attr', 'eol', '--', file], { cwd: ROOT, encoding: 'utf8' }).trim().split(': ').at(-1);
}

function projectWith(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'line-endings-'));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), content);
  }
  return dir;
}

test('git 은 .sh 를 LF 로, .bat 과 .ps1 을 CRLF 로 푼다', () => {
  assert.deepEqual(['a.sh', 'templates/b.bat', 'c.ps1'].map(checkoutEol), ['lf', 'crlf', 'crlf']);
});

test('만든 프로젝트의 .bat 은 CRLF, .sh 는 LF 가 되고 다른 파일은 그대로다', async (t) => {
  const dir = projectWith({
    'install.bat': '@echo off\r\n:: 팁\necho 끝\n',
    'start.bat': '@echo off\r\npause\r\n',
    'scripts/seed.sh': '#!/usr/bin/env bash\r\necho 끝\r\n',
    'README.md': 'a\nb\r\n',
  });
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const { applyScriptLineEndings } = await import('../../src/line-endings.ts');

  await applyScriptLineEndings(dir);

  const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
  assert.equal(read('install.bat'), '@echo off\r\n:: 팁\r\necho 끝\r\n');
  assert.equal(read('start.bat'), '@echo off\r\npause\r\n');
  assert.equal(read('scripts/seed.sh'), '#!/usr/bin/env bash\necho 끝\n');
  assert.equal(read('README.md'), 'a\nb\r\n');
});

test('줄 끝을 바꿔도 실행 권한이 남는다', { skip: process.platform === 'win32' && 'Windows 에는 실행 권한이 없다' }, async (t) => {
  const dir = projectWith({ 'start.sh': '#!/usr/bin/env bash\r\n' });
  t.after(() => fs.rmSync(dir, { recursive: true }));
  fs.chmodSync(path.join(dir, 'start.sh'), 0o755);
  const { applyScriptLineEndings } = await import('../../src/line-endings.ts');

  await applyScriptLineEndings(dir);

  assert.equal(fs.statSync(path.join(dir, 'start.sh')).mode & 0o777, 0o755);
});
