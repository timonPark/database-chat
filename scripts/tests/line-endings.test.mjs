// 스크립트의 줄 끝을 본다: git 이 풀어 놓는 방식과, 스캐폴더가 만든 프로젝트.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --import tsx --test scripts/tests/line-endings.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { toCrlf, toLf, writeTemplateBatFiles } from '../../src/line-endings.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function checkoutEol(file) {
  return execFileSync('git', ['check-attr', 'eol', '--', file], { cwd: ROOT, encoding: 'utf8' }).trim().split(': ').at(-1);
}

function folderWith(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'line-endings-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  for (const [name, content] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), content);
  return dir;
}

test('git 은 .sh 를 LF 로, .bat 과 .ps1 을 CRLF 로 푼다', () => {
  assert.deepEqual(['a.sh', 'templates/b.bat', 'c.ps1'].map(checkoutEol), ['lf', 'crlf', 'crlf']);
});

test('줄 끝이 섞여 있어도 한 가지로 맞춘다', () => {
  assert.equal(toCrlf('a\r\nb\nc\n'), 'a\r\nb\r\nc\r\n');
  assert.equal(toLf('a\r\nb\nc\r\n'), 'a\nb\nc\n');
});

test('템플릿의 .bat 은 CRLF 로 쓰고, 폴더에 원래 있던 파일은 그대로 둔다', async (t) => {
  const cp949 = Buffer.from([0xb0, 0xa1, 0x0a]);
  const template = folderWith(t, { 'start.bat': '@echo off\necho 끝\n', 'index.md': 'a\n' });
  const project = folderWith(t, { 'start.bat': '@echo off\necho 끝\n', 'index.md': 'a\n', 'mine.bat': cp949 });

  await writeTemplateBatFiles(template, project);

  assert.equal(fs.readFileSync(path.join(project, 'start.bat'), 'utf8'), '@echo off\r\necho 끝\r\n');
  assert.equal(fs.readFileSync(path.join(project, 'index.md'), 'utf8'), 'a\n');
  assert.deepEqual(fs.readFileSync(path.join(project, 'mine.bat')), cp949);
});
