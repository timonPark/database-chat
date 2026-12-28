# #392 Windows Claude · Codex 앱에서 스키마 생성이 실패하면 있던 테이블 문서가 사라지는 문제 고치기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/392 |
| 브랜치 | issue/392-keep-schema-files |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-28 11:20 |
| 완료 시간 | |
| PR | https://github.com/timonPark/database-chat/pull/399 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-28 12:11 | PR 확인 대기 | 2026-12-28 13:16 |

## 이력

### 2026-12-28 11:21 before 1. 이슈 식별자 받기

#392. 세션에 넘겨받은 브리핑(`.claude/issue-briefs/issue-392.md`)으로 시작했다.

### 2026-12-28 11:22 before 2. 이슈 읽기

라벨 `FIX`, `platform:windows`. 막는 이슈 없음, 댓글 없음, 마일스톤 없음. 에픽 #376. 이 PC 는 Windows 라 그대로 진행한다.

### 2026-12-28 11:22 before 3. 브랜치 생성

`origin/main`(55ec7d0)에서 `issue/392-keep-schema-files` 와 worktree `../database-chat-392-keep-schema-files` 를 만들었다. 원래 폴더는 `C:/Project/database-chat`.

### 2026-12-28 11:22 before 4. worktree 로 들어가기

준비 명령(`npm ci` 와 옛 기록 복사)이 성공했고 `git status --short` 에 아무것도 없다.

### 2026-12-28 11:22 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. 처음에 이슈 주소의 저장소 이름을 `create-database-chat` 으로 잘못 적어, 커밋하기 전에 지우고 `gh issue view` 가 준 주소로 다시 만들었다. GitHub 프로젝트는 쓰지 않는다.

### 2026-12-28 11:22 before 6. 브레인스토밍

되짚기: Windows Claude · Codex 앱 10개의 `generate-schema.ts` 가 LLM 을 부르기 전에 대상 상세 파일을 모두 지운다. 호출이 실패하면 옛 파일도 새 파일도 없다. 답을 받은 뒤에 배치마다 지우고 쓰게 한다.

코드를 읽고 찾은, 이슈에 없는 것:
- 답에 쓸 파일이 없어 옛 파일을 남기면, #379 의 정리는 "상세 파일이 다 있다"고 보고 DB 에서 지운 컬렉션의 파일을 지운다. 지금은 만들지 못한 것이 있으면 남기므로, 정리가 그대로이려면 이번에 못 만든 이름을 넘겨야 한다.
- Codex 의 안내 `"2) 부분 업데이트 — .md 없는 테이블만" 으로 재시도하세요` 는 옛 파일을 남긴 테이블에는 맞지 않는다(파일이 있어 대상에서 빠진다). 어느 쪽에도 맞는 "3) 직접 지정한 테이블만" 으로 바꾼다.
- 다른 프로그램이 열어 둔 상세 파일이 있으면 지금은 앞의 파일을 지운 뒤 LLM 을 부르기 전에 오류로 끝난다. 같은 종류의 잃음이라, 지우지 못한 파일은 두고 나머지를 쓴다. 그 파일은 저장 실패로 알린다.

구현 방법: `run-claude.ts` 와 `run-codex.ts` 의 `writeFilesWith*` 가 답을 읽은 뒤, 부탁받았을 때만(`replaceOld`) 옛 파일을 지우고 쓴다. 앱 10개는 앞에서 지우던 부분을 빼고 그 인자를 넘긴다.
- 버린 것: 쓴 뒤에 앱마다 빠진 파일만 지우기. 10곳에 같은 코드가 생기고, DB 에서 이름의 대소문자만 바뀐 컬렉션은 옛 이름의 파일에 덮어써져 목록에 옛 이름이 남는다.
- 항상 지우기를 버린 이유: 목록 단계(`index.md`)는 빠진 파일이 있으면 다시 불러 채우므로, 지우면 앞에서 쓴 것이 사라진다. 그 단계는 범위 밖이다.

만들 것: 위의 동작을 Claude · Codex 앱 10개에. 내놓는 것 없음.
만들지 않을 것: Mac 앱, Gemini 앱, 목록과 매핑을 만드는 단계.
완료 기준: 이슈의 다섯 개 그대로. 수치 목표 없음.
확인 수단: 흉내 CLI 와 흉내 DB(`scripts/tests/windows-app.mjs`). 두 번째 호출부터 실패하는 흉내가 없어 더한다.
여쭐 것: 없음. 용어집, 결정 기록과 어긋나는 것 없음.
판단한 카테고리: `FIX`. 있던 파일이 사라지는 잘못된 동작을 고친다.

### 2026-12-28 11:22 before 7. 이슈 카테고리 확정

`FIX`. 붙어 있던 라벨과 같다.

### 2026-12-28 11:22 before 8. 과거 기록 확인

- `0377-gemini-default-model.md`: Gemini 앱 5개에서 같은 문제를 고쳤다. 답을 읽은 뒤 배치마다 지운다.
- `0379-windows-stale-collections.md`: DB 에서 지운 컬렉션의 정리. 만들지 못한 상세 파일이 있으면 남긴다.
- `0367-windows-claude-env-block.md`: `run-claude.ts` 를 만들었다.

### 2026-12-28 11:22 before 9. 플랜 작성

1. 흉내 CLI 에 "몇 번째 호출부터 실패" 를 더하고 `scripts/tests/windows-keep-details.test.mjs` 를 쓴다. 확인: 고치기 전 코드에서 실패한다.
2. `run-claude.ts`, `run-codex.ts`, `generate-schema.ts` 10개를 고친다. 확인: 새 테스트 통과.
3. MongoDB 앱 2개의 정리가 이번에 못 만든 이름을 보게 한다. 확인: 새 테스트와 `windows-dropped-collections` 통과.
4. 기존 Windows 테스트, `scripts/check.sh`, `scripts/check.sh templates`, 새로 만든 앱의 `run-cases.mjs`. 확인: 통과.

### 2026-12-28 11:43 FIX 1. 버그 재현 대기

이슈가 테스트로 재현하라고 해 멈추지 않았다. `scripts/tests/windows-keep-details.test.mjs`(49건)를 쓰고, 고치기 전 코드에서 돌렸다: 17 통과, 32 실패, 건너뜀 0.
- LLM 호출이 실패하는 테스트가 앱 10개 모두에서 실패했다. 본 실패: `+ {}` / `- { orders: '# 예전 orders\n', users: '# 예전 users\n' }`.
- 두 번째 배치에서 실패하는 테스트(claude-mysql, codex-mysql)도 실패했다: `t11` 부터 파일이 없다.
- 처음 돌린 명령은 `cat > /dev/null` 을 잘못 넣어 입력을 기다리며 10분 동안 멈췄다. 테스트는 돌지 않았고, 그 작업만 끄고 다시 돌렸다(21초).

### 2026-12-28 11:43 FIX 2. 코드 수정

- `run-claude.ts`, `run-codex.ts`: `writeFilesWith*` 에 `replaceOld` 를 더했다. 답을 읽은 뒤 쓸 파일이 하나라도 있으면 부탁한 파일의 옛것을 지우고 쓴다. 지우지 못한 파일은 두고, 쓸 때 저장 실패로 알린다.
- `generate-schema.ts` 10개: LLM 을 부르기 전에 지우던 부분과 "기존 .md 재생성 대상 N개 삭제" 줄을 뺐다.
- MongoDB 앱 2개: `removeDropped` 가 이번에 못 만든 이름을 받는다.
- Codex 앱 5개: 못 만든 테이블의 재시도 안내를 "3) 부분 업데이트 — 직접 지정한 테이블만" 으로 바꿨다.
- `docs/windows-platform-spec.md` 5절의 순서에 지우는 때를 적었다.

### 2026-12-28 11:43 FIX 3. 테스트·검사 통과

모두 2026-12-28, Windows 11, Node.js 26.15.0. 건너뜀은 모두 0.
- `windows-keep-details` 49, `windows-dropped-collections` 21, `windows-env-block` 89, `windows-gemini-model` 13, `windows-mssql-host` 9, `find-cli` 62, `compose-template` 10, `windows-history` 30건 통과.
- `scripts/check.sh` 통과(Windows 라 첫 질문과 실행 권한은 확인하지 못함). `scripts/check.sh templates`: 달라진 Windows 템플릿 10개의 타입 검사 통과.
- 진짜 CLI 와 진짜 MSSQL(`AdventureWorksLT2022`, 조회만)로 새로 만든 claude-mssql, codex-mssql: 옛 상세 파일 12개가 있는 채 전체 업데이트를 돌려 둘 다 종료 코드 0, 파일 12개, 옛 내용이 남은 파일 0개. 이어 없는 모델(`no-such-model-392`)로 돌려 둘 다 `배치 1 오류` 와 종료 코드 1, 파일 12개의 내용이 그대로다.
- `run-cases.mjs`: claude-mssql 29건(직접 16, 자연어 13) 통과. codex-mssql 직접 16건과 `TC-01` 통과. codex 의 나머지 자연어 12건은 채팅을 고치지 않아 돌리지 않았다.
- 진짜 DB 로 확인하지 못함: MySQL, PostgreSQL, Oracle, MongoDB 앱(흉내로만 봄).

### 2026-12-28 11:56 after 1. 테스트·검사와 검토

검토: 서브에이전트(Claude Opus 5.6), 커밋 f2dadbc1826f5dd6ce2e2e064394d01f63eb0750, 약 6분 28초. 지적 3건. 완료 기준 다섯 개는 채웠다고 했다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `run-claude.ts`, `run-codex.ts` 의 옛 파일 지우기 | 대소문자만 다른 이름이 다른 배치에 있고 뒤의 것이 답에 빠지면, 앞 배치가 쓴 새 파일을 지운다 | 적합, 반영 | `main` 보다 나빠진 것이다. 테스트가 claude-mysql, codex-mysql 에서 실패했다: `Log` 가 없다 |
| 서브에이전트 | `codex-mongodb/scripts/generate-schema.ts` | 이름에 `:` 가 있으면 숨은 스트림에 써지고도 만든 것으로 세어 #379 의 정리가 돈다 | 적합, 반영 | `main` 과 달라진 것이다. codex-mongodb 의 테스트가 실패했다: `dropped` 가 없다. `run-codex.ts` 에 `run-claude.ts` 와 같은 `:` 검사를 넣었다 |
| 서브에이전트 | 옛 파일 지우기 | 답에 있는 것이 쓸 수 없는 이름뿐이어도 옛 파일을 지운다 | 적합, 반영 | 고치기 전에도 잃던 것이다. 테스트가 claude-mysql, codex-mysql 에서 실패했다: `users` 가 없다 |

반영: 답을 받으면 파일마다 옛것을 지우고 쓴 다음, 하나라도 썼을 때만 빠진 파일의 옛것을 지운다. 이번 실행에서 쓴 파일은(대소문자를 가리지 않고) 지우지 않는다. 인자 이름은 `replaceOld` 에서 `removeOld` 로 바꿨다. `fs.rmSync` 를 쓰기 앞에 두어 목록과 ERD 파일도 지운 뒤 쓰지만 결과는 같다.

더한 테스트는 6개다. 고치기 전에 5개가 실패했고, 1개(claude-mongodb 의 `:`)는 이미 맞게 동작해 통과했다. 대소문자 테스트는 처음에 두 번째 배치의 답이 비어 지우는 길을 타지 않아 통과했고, 답이 있는 테이블을 더해 실패를 봤다.

다시 돌린 것(2026-12-28, 건너뜀 0): `windows-keep-details` 55, `windows-dropped-collections` 21, `windows-env-block` 89, `windows-gemini-model` 13, `windows-mssql-host` 9, `windows-history` 30, `find-cli` 62, `compose-template` 10건 통과. `scripts/check.sh` 와 `scripts/check.sh templates`(Windows 템플릿 10개) 통과. 진짜 CLI 와 MSSQL 로 claude-mssql, codex-mssql 의 성공과 실패를 다시 돌려 앞과 같은 결과를 얻었다. `run-cases.mjs` 는 서버가 쓰는 코드가 바뀌지 않아 다시 돌리지 않았다.

### 2026-12-28 12:03 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인 1: 새 서브에이전트(Claude Opus 5.6), 커밋 12e635a02e0b89dcbfae95ae776bb28bad5661e4, 약 2분 31초. 앞의 지적 3건은 고쳐졌다고 했고, 새 지적 3건이 나왔다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `run-claude.ts`, `run-codex.ts` 의 `removeSkipped` | 답에 있었지만 잠겨서 못 쓴 파일도 지울 대상이라, 그 사이 잠금이 풀리면 옛 파일을 잃는다 | 적합, 반영 | 지울 대상을 답에 내용이 없는 파일로 좁혔다. 잠금이 풀리는 순간을 맞춰야 해 테스트는 더하지 않았다 |
| 서브에이전트 | 같은 파일의 `writeAnswer` | 지우기가 항상 돌고 실패하면 쓰지도 않아, 쓸 수는 있고 지울 수는 없는 파일(`erd.mmd` 등)을 갱신하지 못한다 | 적합, 반영 | 상세 파일을 쓸 때만 지우고, 지우지 못해도 쓴다. 테스트 4개가 고치기 전에 실패했다 |
| 서브에이전트 | 이 기록의 앞 항목 | "목록과 ERD 파일도 지운 뒤 쓰지만 결과는 같다"는 사실이 아니다 | 적합, 반영 | 이제 목록과 ERD 파일은 지우지 않고 전처럼 덮어쓴다 |

다시 돌린 것(2026-12-28, 건너뜀 0): `windows-keep-details` 59, `windows-dropped-collections` 21, `windows-env-block` 89, `windows-gemini-model` 13, `windows-mssql-host` 9, `windows-history` 30, `find-cli` 62, `compose-template` 10건 통과. `scripts/check.sh` 와 `scripts/check.sh templates`(Windows 템플릿 10개) 통과. 진짜 CLI 로 성공하는 전체 업데이트는 이 반영 뒤에 다시 돌리지 않았다.

### 2026-12-28 12:06 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인 2: 새 서브에이전트(Claude Opus 5.6), 커밋 c2d1510. 앞의 지적 3건은 말한 경로에서 고쳐졌고, 더한 테스트 4개는 고치기 전 코드에서 모두 실패한다고 했다. 새 지적 1건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `run-claude.ts`, `run-codex.ts` 의 `removeSkipped` | 앞 배치에서 `Log` 가 잠겨 저장되지 않고, 잠금이 풀린 뒤 뒤 배치의 답에 `log` 가 빠지면 옛 `Log.md` 를 지운다 | 적합, 반영하지 않음 | 두 번째 확인에서 나온 것이라 고치지 않고 PR 확인에서 알린다. 대소문자만 다른 이름, 잠금, 배치 사이의 잠금 해제, 답 누락이 모두 겹쳐야 한다 |

`run-cases.mjs` 는 첫 커밋의 코드로 돌린 것이 마지막이다. 그 뒤로 서버가 쓰는 코드는 바뀌지 않았다.

### 2026-12-28 12:06 after 2. 커밋 · 푸시 · PR

푸시하고 PR 을 만들었다: https://github.com/timonPark/database-chat/pull/399 (`risk:low`). 만들기 전에 `origin/main` 에 #385(문서만)가 들어와 있었다.

### 2026-12-28 12:11 after 3. PR 확인

- CI: 실행되지 않았다(`gh pr checks 399` → "no checks reported"). 바뀐 파일이 `check.yml` 의 `paths` 에 들지 않는다.
- 시연(진짜 CLI, 진짜 MSSQL 조회, 지금 코드): 보이는 터미널 창에서 claude-mssql, codex-mssql 을 하나씩, 없는 모델로 `npm run schema` 를 실패시켰다. 둘 다 종료 코드 1, 테이블 문서 12개의 이름과 내용이 그대로다. 결과가 나온 뒤 30초 두고 창이 닫혔고 남은 프로세스는 0개다. 나머지 앱 8개와 Codex 의 바뀐 재시도 안내는 보이지 않았다.
- 창이 앞에 있는지 확인하는 스크립트를 두 번 고쳐 시연을 세 번 띄웠다. 처음에는 conhost 의 창 핸들이 0 이었고, 다음에는 `npm` 이 창 제목을 바꿔 제목으로 찾지 못했다. 창의 주인인 자식 프로세스 번호로 찾았다.
- PR 확인에서 알릴 것: 남은 지적 1건, 범위 밖 2건(Claude SQL 앱의 마지막 단계가 `index.md` 와 매핑을 LLM 을 부르기 전에 지움, Gemini 앱에서 잠긴 문서가 있으면 배치의 앞 문서를 지운 뒤 멈춤. 둘 다 코드로만 봄).

### 2026-12-28 13:16 after 4. 추가 작업 또는 머지

- 사용자: "이거 시연 해야되는거죠?" → 해야 하고 이미 했다고 답했다.
- 사용자: "아니 저는 정확히 못봐서 다시 해주세요" → 창을 화면 가득 키우고, 실패 뒤 문서마다 "그대로"를 붙이고, 결과를 1분 둔 채로 claude-mssql, codex-mssql 을 하나씩 다시 보였다. 둘 다 종료 코드 1, 문서 12개가 그대로다. 두 창은 시작과 결과가 나온 때 모두 맨 앞이었고, 닫힌 뒤 남은 프로세스는 0개다.
- 사용자: "일부러 실패를 일으킨거에요?" → 그렇다고, 이유와 방법을 답했다.
- 사용자: "네 머지해주세요" → 승인. PR 은 `OPEN`, `MERGEABLE`, 리뷰와 댓글 0개다.
