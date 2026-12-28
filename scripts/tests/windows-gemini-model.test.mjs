// Windows Gemini 앱이 부르는 모델과, 그 모델이 agy 에 없을 때의 안내를 본다. CLI 와 DB 패키지는 가짜다.
// 기본값이 진짜 agy models 에 있는지는 보지 못한다.
// 돌리기 (Windows, 저장소 루트에서, npm ci 뒤): node --test scripts/tests/windows-gemini-model.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { DATABASES, callsOf, chat, createProject, runScript, setUp, tearDown } from './windows-app.mjs';

const SKIP = process.platform !== 'win32' && 'Windows 의 CLI 실행 방법으로 시험한다';
const SCRIPTS = { mongodb: ['generate-schema.ts', 'generate-index.ts', 'generate-erd.ts'] };
const scriptsOf = (database) => SCRIPTS[database] ?? ['generate-schema.ts'];
const OLD_MODEL = 'gemini-3.8-flash-medium';
// agy 1.6.4 가 모르는 모델에 내는 오류의 앞부분
const UNKNOWN_MODEL = `error: invalid model selection (--model "${OLD_MODEL}" --effort ""): model ${OLD_MODEL} is not recognized as a known model or custom model in settings\nAvailable models:\n  Gemini Hydrogen (Low)`;

const docOf = (database, project) => path.join(project, database === 'mongodb' ? 'collections' : 'tables', 'users.md');
const modelsOf = (project) => callsOf(project).map(({ args }) => args[args.indexOf('--model') + 1]);

async function newProject(database, name) {
  const project = await createProject(`gemini-${database}`, name);
  fs.writeFileSync(docOf(database, project), '# users\n\n## 필드 목록\n\n| 필드명 | 타입 | 설명 |\n|---|---|---|\n| `name` | String | 이름 |\n');
  return project;
}

function assertGuided(output, project) {
  for (const part of [OLD_MODEL, 'agy models', '.env 의 GEMINI_MODEL']) assert.ok(output.includes(part), output);
  assert.deepEqual([...new Set(modelsOf(project))], [OLD_MODEL]); // .env 의 모델로 불렀다
}

describe('Windows Gemini 앱의 모델', { skip: SKIP }, () => {
  before(() => setUp('windows-gemini-model'));
  after(tearDown);

  test('기본 모델은 다섯 앱의 .env.example, 채팅, 스키마 · ERD 생성에서 모두 같다', async () => {
    const found = new Set();
    for (const database of DATABASES) {
      const project = await newProject(database, 'default');
      found.add(fs.readFileSync(path.join(project, '.env.example'), 'utf8').match(/^GEMINI_MODEL=(.*?)\r?$/m)[1]);
      for (const script of scriptsOf(database)) await runScript(`gemini-${database}`, project, script);
      await chat(`gemini-${database}`, project);
      for (const model of modelsOf(project)) found.add(model);
    }
    assert.equal(found.size, 1, [...found].join(', '));
    assert.notEqual([...found][0], OLD_MODEL);
  });

  for (const database of DATABASES) {
    const combo = `gemini-${database}`;
    test(`${combo}: .env 의 모델이 agy 에 없으면 채팅이 고치는 방법을 알린다`, async () => {
      const project = await newProject(database, 'chat');
      fs.appendFileSync(path.join(project, '.env'), `GEMINI_MODEL=${OLD_MODEL}\r\n`);
      assertGuided(await chat(combo, project, { error: UNKNOWN_MODEL }), project);
    });

    for (const script of scriptsOf(database)) {
      test(`${combo}: .env 의 모델이 agy 에 없으면 ${script} 가 고치는 방법을 알린다`, async () => {
        const project = await newProject(database, script);
        fs.appendFileSync(path.join(project, '.env'), `GEMINI_MODEL=${OLD_MODEL}\r\n`);
        const { output } = await runScript(combo, project, script, { error: UNKNOWN_MODEL });
        assertGuided(output, project);
        assert.ok(fs.existsSync(docOf(database, project))); // 있던 문서를 지우지 않는다
      });
    }
  }
});
