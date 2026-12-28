# #379 Windows MongoDB 앱에서 지운 컬렉션이 스키마를 다시 만들어도 목록에 남는 문제 고치기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/379 |
| 브랜치 | issue/379-windows-stale-collections |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-28 09:22 |
| 완료 시간 | |
| PR | https://github.com/timonPark/database-chat/pull/386 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-28 10:01 | after 3. PR 확인 대기 | 2026-12-28 10:07 |

## 이력

### 2026-12-28 09:22 before 5. 이슈 기록 생성 · 진행 표시

- 1~4단계: 이슈 #379 를 읽었다(열림, `FIX`, `platform:windows`, 막는 이슈 #245 는 닫힘, 댓글 없음, 에픽 #376). `origin/main` 9c6c11f 에서 worktree 와 브랜치를 만들고 worktree 준비 명령이 성공했다(`git status --short` 비어 있음).
- GitHub 프로젝트는 설정이 `없음` 이라 진행 표시를 건너뛴다.

### 2026-12-28 09:25 before 6. 브레인스토밍

- 읽은 것: 이슈, `CLAUDE.md`, `GLOSSARY.md`, Windows MongoDB 앱 3개의 `generate-schema.ts`·`generate-index.ts`, `server.ts` 의 목록 읽는 곳, `seeds/mongodb/extract-schema.ts`, `scripts/tests/windows-app.mjs`, `docs/windows-platform-spec.md` 3절, `README.ko.md` 의 상세 파일 안내. 결정 기록 0001~0004 는 제목만 보았고 이 이슈에 닿는 것이 없다(0004 는 비즈니스 정의).
- 되짚기: `generate-schema.ts` 는 다시 만들 컬렉션의 파일만 지우고, `generate-index.ts` 는 `collections/*.md` 를 모두 읽어 목록과 매핑을 만든다. 그래서 지운 컬렉션의 파일이 남으면 목록과 매핑에도 남는다. 세 앱이 같다.
- 이슈가 놓친 경우:
  - `extract-schema.ts` 는 뷰와 `system.*` 를 뺀다. 추출 결과에 없는 이름을 모두 지우면 사용자가 직접 적어 둔 뷰의 상세 파일(`README.ko.md` 가 상세 파일을 추가하라고 안내한다)도 지워진다. 뷰는 DB 에 있는 이름이므로 지우지 않는다.
  - Windows 는 파일 이름의 대소문자를 가리지 않는다. Gemini 는 LLM 이 답한 이름으로 파일을 쓰므로 `Users` 의 파일이 `users.md` 일 수 있다. 대소문자를 가리지 않고 견준다.
  - 배치가 오류 없이 끝나도 파일 몇 개가 빠질 수 있다. 이때도 "모두 만들어진 뒤"가 아니므로 지우지 않고, 건너뛴 것을 터미널에 알린다.
- 방법: `templates/shared/windows/mongodb/scripts/remove-dropped.ts` 가 DB 의 모든 이름을 읽어 거기 없는 상세 파일을 지운다. 세 앱의 `generate-schema.ts` 는 전체 업데이트이고 상세 파일이 모두 있을 때만 목록을 만들기 전에 부른다. DB 접속 값은 LLM 을 부르는 프로세스로 읽어 들이지 않는다.
- 버린 대안: `seeds/mongodb/extract-schema.ts` 가 뷰의 이름도 내보내기. Mac 앱과 함께 쓰는 파일이고 그 출력이 프롬프트에 들어간다.
- 만들 것: 위 스크립트와 호출, 테스트, `docs/windows-platform-spec.md` 3절의 순서.
- 만들지 않을 것: SQL 앱, Mac 앱, 다시 만들 컬렉션의 파일을 다루는 방법.
- 완료 기준: 이슈의 여섯 가지. 그리고 DB 에 있는 뷰의 상세 파일이 그대로다.
- 확인 수단: 흉내 CLI 와 흉내 DB 로 스크립트를 끝까지 돌리는 테스트. 진짜 MongoDB(10.98.99.227:27018)는 저장소의 시험용 값으로 조회만 한다. 모자란 것 없음.
- 카테고리: `FIX`. 있던 기능이 틀리게 동작한다.

### 2026-12-28 09:25 before 7. 이슈 카테고리 확정

`FIX`. 라벨과 같다.

### 2026-12-28 09:25 before 8. 과거 기록 확인

낱말 `generate-schema`, `collections/`, `MongoDB` 로 찾았다. `0245-win-history-defs.md`(이 문제를 처음 알림), `0359-windows-env-block.md`(스크립트가 파일을 쓰게 바꿈, 스키마 스크립트 테스트의 본보기), `0312-shared-windows-files.md`(공유 파일).

### 2026-12-28 09:25 before 9. 플랜 작성

1. 흉내 DB 에 이름 목록을 더하고 `scripts/tests/windows-dropped-collections.test.mjs` 를 쓴다. 확인: 지금 코드에서 "전부 다시 만들기"가 실패한다.
2. `remove-dropped.ts` 와 세 앱의 호출을 쓴다. 확인: 새 테스트가 통과한다.
3. 지키는 조건(부분 업데이트, 빠진 파일, 빈 DB, 뷰, 대소문자)마다 코드를 잠시 깨뜨려 테스트가 실패하는지 본다.
4. 문서의 순서를 고치고 설정의 검사를 돌린다.
5. 진짜 MongoDB 와 진짜 LLM 으로 앱 하나를 만들어 이슈의 확인 방법과 `run-cases.mjs` 를 돌린다.

### 2026-12-28 09:26 FIX 1. 버그 재현 대기

테스트로 직접 재현할 수 있는 버그라 멈추지 않았다. 고치기 전 코드에 `node --test scripts/tests/windows-dropped-collections.test.mjs`(Windows 11, Node v26.15.0): 15건 중 6 통과, 9 실패, 건너뜀 0.
- 실패: 세 앱마다 "전부 다시 만들기"와 "뷰와 대소문자"(`+ 'dropped.md'` 가 남음), "호출이 실패하거나 파일이 빠짐"(건너뛰었다는 알림이 없음).
- 통과: 세 앱마다 "빠진 것만, 고른 것만"과 "하나도 읽지 못함". 지금도 지우지 않으므로 고친 뒤 조건을 깨뜨려 실패할 수 있는지 본다.
- 이 앞에 한 번 더 돌렸다. 이 PC 에 `python` 이 없어 흉내 DB 의 수정이 빠졌고, 추출이 끝까지 되지 않아 12건이 실패했다. 재현으로 치지 않는다.

### 2026-12-28 09:35 FIX 2. 코드 수정

- `templates/shared/windows/mongodb/scripts/remove-dropped.ts` 를 더하고, 세 앱의 `generate-schema.ts` 가 전체 업데이트에서 목록을 만들기 전에 부른다. 지운 이름을 터미널에 보이고, 못 만든 상세 파일이 있으면 남겨 둔다고 알린다. `docs/windows-platform-spec.md` 3절의 순서에 한 단계를 더했다.
- 새 테스트 15건 통과(실패 0, 건너뜀 0). 처음에는 2건이 실패했다: 대문자 파일 이름이 먼저 정렬되는 것을 테스트가 틀리게 견줬다.
- 조건을 하나씩 깨뜨려 테스트가 실패하는지 보았다: 빈 DB 조건을 없앰 3 실패, 모두 만들었는지 보지 않음 3 실패, 부분 업데이트에서도 지움 3 실패, 뷰를 뺌 3 실패, 대소문자를 가림 1 실패(Gemini). 되돌린 파일이 같은 것을 `cmp` 로 확인했다. "부분 업데이트"는 처음에 줄 끝 때문에 바꾸지 못한 채 돌아 다시 했다.

### 2026-12-28 09:35 FIX 3. 테스트·검사 통과

- `scripts/check.sh && scripts/check.sh templates`: 통과. Windows MongoDB 템플릿 3개의 타입 검사 통과.
- `windows-env-block` 89건: 처음에는 1건(gemini-mongodb 의 `notes.md`)이 세 번 모두 실패했다. 가짜 추출 결과에는 있는 컬렉션이 흉내 DB 의 이름 목록에는 없어 새 단계가 지웠다. 진짜 DB 에서는 둘이 같으므로 테스트의 흉내 DB 를 맞췄고 89건 통과했다.
- `windows-mongo-sensitive-fields` 27건, `compose-template` 10건, `line-endings` 3건, `windows-readme` 17건, `windows-history` 30건 통과. 모두 건너뜀 0.

### 2026-12-28 09:41 after 1. 테스트·검사와 검토

- 사용자: 시연 가능해요?
- 실제 확인(2026-12-28, claude-mongodb 앱 하나, 진짜 MongoDB `sample_data` 를 조회만, 진짜 Claude `claude-haiku-4-5-20251001`): DB 에 없는 `old_dropped.md` 를 넣고 전체 업데이트를 돌렸다. 종료 코드 0, 상세 파일 23개, 목록과 매핑에 각각 23행, `old_dropped` 0건. 터미널에 "DB 에 없는 컬렉션의 상세 파일 1개 삭제: old_dropped" 가 나왔다.
- 시연: PR 을 만들기 전에 사용자가 물어 먼저 보였다. 파일을 다시 넣고 목록까지 다시 만들어 고치기 전 상태를 만든 뒤, 평소 Chrome 의 새 창과 터미널 창에서 전체 업데이트를 다시 돌렸다. 화면의 테이블 정보에서 `old_dropped` 가 있다가 없어졌다. 진짜 DB 에 뷰가 없어 뷰는 흉내 DB 로만 확인했다. Gemini 와 Codex 앱도 흉내 CLI 로만 확인했다.
- 독립 검토는 아직 끝나지 않았다.

단계가 끝나지 않음.

### 2026-12-28 09:46 after 1. 테스트·검사와 검토

- 사용자: 본인이 테스트한 창은 본인이 닫아야 죠
- 시연을 마친 뒤 Chrome 창과 터미널 창을 열어 둔 채 사용자의 다음 말을 기다리고 있었다. 이 말을 듣고 창과 서버를 닫았다.

단계가 끝나지 않음.

### 2026-12-28 09:48 after 1. 테스트·검사와 검토

검토: Claude Code 서브에이전트, Claude Opus 5.6, 8분 25초. 지적 9건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `remove-dropped.ts:25` | 이름에 공백이 있는 뷰의 상세 파일을 지운다 | 적합, 반영 | DB 이름과 파일 이름을 같은 규칙(`fileKey`)으로 바꿔 견준다. 더한 테스트가 고치기 전에 세 앱에서 실패했다 |
| 서브에이전트 | Gemini `generate-schema.ts` | 이름에 공백이나 `/` 가 있으면 정리하지 못한다 | 적합, 반영 | 만들었는지도 `fileKey` 로 본다(`withoutDetail`). 같은 테스트 |
| 서브에이전트 | `remove-dropped.ts:30` | 지우다 실패하면 이름이 나오지 않는다 | 적합, 반영 | 나머지를 계속 지우고, 못 지운 이름과 정리 실패를 알린다. 더한 테스트가 고치기 전에 세 앱에서 실패했다 |
| 서브에이전트 | 이 기록 | `run-cases.mjs` 결과와 SQL 앱을 본 결과가 없다 | 적합, 반영 | 아래에 적는다 |
| 서브에이전트 | `remove-dropped.ts:25` | 이름에 `\|` 가 있는 컬렉션의 새 파일을 지운다 | 적합, 반영 | `fileKey` 로 함께 풀린다. 같은 테스트에 `a\|b` 를 넣었다 |
| 서브에이전트 | `removeDropped` 의 안내 | "다시 실행하면 정리합니다"가 틀릴 때가 있다 | 적합, 반영 | 그 말을 빼고 만들지 못한 이름을 보인다. 이름을 보는 테스트가 고치기 전에 세 앱에서 실패했다 |
| 서브에이전트 | 새 테스트 | 공백 이름과 지우기 실패의 테스트가 없다 | 적합, 반영 | 앱마다 2건을 더했다 |
| 서브에이전트 | 이 기록 | `windows-platform-spec.md` 의 3절이 아니라 5절이다 | 적합, 반영 | 앞 항목의 "3절"은 모두 5절이 맞다 |
| 서브에이전트 | 범위 선택 메뉴 | 전체 업데이트가 파일을 지운다는 말이 없다 | 적합, 반영 | 메뉴에 "DB 에 없는 컬렉션의 .md 삭제"를 더했다. 채팅 화면의 문구가 아니라 여쭙지 않았다 |

- 고치기 전에 더한 테스트를 돌렸다: 21건 중 12 통과, 9 실패. 고친 뒤 21 통과, 건너뜀 0.
- 고친 뒤 다시 돌린 것: `scripts/check.sh && scripts/check.sh templates` 통과, `windows-env-block` 89, `windows-history` 30, `windows-mongo-sensitive-fields` 27, `windows-readme` 17, `compose-template` 10, `line-endings` 3건 통과. 모두 건너뜀 0.
- 진짜 MongoDB 에 고친 `remove-dropped.ts` 만 다시 돌렸다: `old_dropped` 를 지우고 상세 파일 23개가 남았다. 진짜 Claude 로 하는 전체 업데이트는 고친 뒤에 다시 돌리지 않았다.
- `run-cases.mjs`(claude-mongodb, 진짜 DB 와 진짜 Claude, 검토 반영 전): 19건 중 통과 19, 확인 필요 0, 실패 0. 반영한 것은 서버가 쓰지 않는 스크립트뿐이라 다시 돌리지 않았다.
- SQL 앱(Windows 12개, 코드로만 봄): 목록과 매핑은 추출 결과로 만들고 ERD 는 `tables/` 를 읽지 않아 지운 테이블이 나오지 않는다. 상세 파일 `tables/<이름>.md` 는 남아, 그 이름의 상세 주소를 직접 열거나 결과 컬럼의 이름을 찾을 때만 쓰일 수 있다.

### 2026-12-28 10:00 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인: Claude Code 서브에이전트, Claude Opus 5.6(걸린 시간은 재지 않음). `git diff b0ed82a` 를 읽었다. 지적 3건. 지우면 안 되는 상세 파일을 지우는 경우는 찾지 못했다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `windows-history.test.mjs:4-5` | 안 쓰게 된 import 두 줄이 남았다 | 적합, 반영 | 지우고 다시 돌렸다: 30건 통과, 건너뜀 0 |
| 서브에이전트 | `windows-dropped-collections.test.mjs:94-96` | "지우지 못했습니다"와 "정리하지 못했습니다" 확인은 고치기 전 실행에서 앞의 비교에 막혀 실패를 보지 못했다 | 적합, 기록에 적음 | 검토자가 두 알림을 각각 깨뜨려 세 앱에서 모두 실패하는 것을 보았다 |
| 서브에이전트 | `removeDropped` | Windows 가 파일로 만들 수 없는 이름(Claude·Codex 의 `/`, 세 앱의 `:`)이 DB 에 있으면 전체 업데이트를 다시 해도 정리되지 않는다 | 적합, 기록에 적음 | 이슈가 정한 "모두 만들어진 뒤에 지운다"를 따른 결과다. 지우지 않는 쪽이고 이유가 터미널에 나온다. PR 확인에서 알린다 |

- 검토자도 저장소 검사와 관련 테스트 7개 파일을 돌려 모두 통과했다.

### 2026-12-28 10:01 after 1. 테스트·검사와 검토

마지막 확인: 서브에이전트, Claude Opus 5.6(걸린 시간은 재지 않음). `git diff 3da49e0` 에서 깨뜨린 것 없음. 기록의 줄 번호 1건: 앞 항목의 `windows-dropped-collections.test.mjs:94-96` 은 `:90, 96` 이 맞다.

### 2026-12-28 10:01 after 2. 커밋 · 푸시 · PR

https://github.com/timonPark/database-chat/pull/386 (`risk:medium`). 푸시한 뒤 만들었다.

### 2026-12-28 10:07 after 3. PR 확인

- 사용자: 시연은 다 마친거 맞죠?
- 사용자: 머지해 주세요
- 승인으로 읽었다. CI 는 바뀐 파일이 워크플로의 `paths` 에 들지 않아 실행되지 않았다.
