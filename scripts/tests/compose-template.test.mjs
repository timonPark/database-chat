// CLI 가 공유 파일(templates/shared)과 템플릿을 합쳐 만드는 결과를 본다. 저장소를 임시 폴더에 복사해 진짜 스캐폴더를 돌린다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --test scripts/tests/compose-template.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let repo;

beforeEach(() => {
  repo = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'compose-template-')));
  for (const name of ['package.json', 'src', 'templates', 'seeds', 'docker', 'scripts/tests/scaffold-answers.mjs']) {
    fs.cpSync(path.join(ROOT, name), path.join(repo, name), {
      recursive: true, filter: (source) => path.basename(source) !== 'node_modules',
    });
  }
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(repo, 'node_modules'), 'junction');
});

afterEach(() => fs.rmSync(repo, { recursive: true, force: true }));

function write(file, content) {
  const target = path.join(repo, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

function scaffold(platform, provider, database) {
  const env = { ...process.env, SCAFFOLD: JSON.stringify({ platform, answers: [provider, database, 'existing', 'npm'] }) };
  const args = ['--import', 'tsx', '--import', './scripts/tests/scaffold-answers.mjs', 'src/index.ts', 'app'];
  const { status, stdout, stderr } = spawnSync(process.execPath, args, { cwd: repo, env, encoding: 'utf8', windowsHide: true });
  return { status, output: stdout + stderr };
}

const inApp = (file) => path.join(repo, 'app', file);

test('공유 폴더와 템플릿에 같은 경로가 있으면 만들지 않고 어느 파일인지 알린다', () => {
  write('templates/shared/mac/common/scripts/probe.ts', '');
  write('templates/mac/claude-mysql/scripts/probe.ts', '');
  const { status, output } = scaffold('darwin', 'claude', 'mysql');
  assert.equal(status, 1, output);
  assert.ok(output.includes(path.join('scripts', 'probe.ts')), output);
  assert.equal(fs.existsSync(path.join(repo, 'app')), false);
});

test('공유 폴더끼리 같은 경로가 있어도 만들지 않는다', () => {
  write('templates/shared/mac/common/scripts/probe.ts', '');
  write('templates/shared/mac/mysql/scripts/probe.ts', '');
  assert.equal(scaffold('darwin', 'claude', 'mysql').status, 1);
  assert.equal(fs.existsSync(path.join(repo, 'app')), false);
});

test('조합에 맞는 공유 폴더만 합친다', () => {
  for (const scope of ['common', 'sql', 'mysql', 'mongodb', 'claude', 'codex']) write(`templates/shared/mac/${scope}/probe/${scope}`, '');
  write('templates/shared/windows/common/probe/windows', '');
  write('templates/shared/all/common/probe/all', '');
  assert.equal(scaffold('darwin', 'claude', 'mysql').status, 0);
  assert.deepEqual(fs.readdirSync(inApp('probe')).sort(), ['all', 'claude', 'common', 'mysql', 'sql']);
});

test('화면의 제품 이름을 조합에 맞게 채운다', () => {
  assert.equal(scaffold('darwin', 'gemini', 'mongodb').status, 0);
  const screen = fs.readFileSync(inApp('public/index.html'), 'utf8');
  assert.match(screen, /<title>Gemini Mongo Chat<\/title>/);
  assert.match(screen, /<h1>Gemini Mongo Chat<\/h1>/);
  assert.doesNotMatch(screen, /PRODUCT_NAME/);
});

test('템플릿 폴더에서 직접 설치한 node_modules 는 가져오지 않는다', () => {
  write('templates/mac/claude-mysql/node_modules/probe/index.js', '');
  assert.equal(scaffold('darwin', 'claude', 'mysql').status, 0);
  assert.equal(fs.existsSync(inApp('node_modules')), false);
});
