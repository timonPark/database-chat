// 프로젝트를 만든 뒤 보이는 보안 안내가 LLM 마다 실제로 하는 것만 말하는지 본다.
// 돌리기 (저장소 루트에서, npm ci 뒤): node --import tsx --test scripts/tests/security-notice.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { securityNotice } from '../../src/security-notice.ts';

const notice = (provider, platform) => securityNotice(provider, platform).join('\n');

for (const provider of ['claude', 'gemini', 'codex']) {
  test(`${provider}: .env 는 사용자가 관리한다고 알리고 README 의 보안 절을 가리킨다`, () => {
    assert.match(notice(provider), /\.env 는 사용자가 직접 관리합니다/);
    assert.match(notice(provider), /README\.ko\.md#보안/);
    // 파일 권한은 LLM 을 막지 못하고, Windows 와 직접 만든 .env 에는 적용하지도 않는다
    assert.doesNotMatch(notice(provider), /0600|3중/);
  });
}

test('codex, gemini, Windows 의 claude 는 읽거나 쓸 수 없다고 알린다', () => {
  for (const text of [notice('codex'), notice('gemini'), notice('claude', 'win32')]) assert.match(text, /LLM 은 \.env 를 읽거나 쓸 수 없습니다/);
  assert.doesNotMatch(notice('claude', 'win32'), /다 막지 못합니다/);
});

test('Mac 의 claude 는 schema, MongoDB 의 erd, Bash 를 허용한 채팅에서 다 막지 못한다고 알린다', () => {
  assert.match(notice('claude', 'darwin'), /다 막지 못합니다.*schema.*MongoDB 의.*erd.*Bash 를 허용.*채팅/);
  assert.doesNotMatch(notice('claude', 'darwin'), /쓸 수 없습니다|전달되지 않습니다/);
});

test('claude 는 두 OS 모두 질문의 @파일 이 전달된다고 알린다', () => {
  for (const platform of ['win32', 'darwin']) assert.match(notice('claude', platform), /@파일.*LLM 에 전달됩니다/);
});

test('안내가 가리키는 절이 README 에 있다', () => {
  assert.match(fs.readFileSync(new URL('../../README.ko.md', import.meta.url), 'utf8'), /^## 보안$/m);
});
