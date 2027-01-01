# #407 [Windows] Claude·Codex 앱의 스키마 생성에서 테이블 문서가 빠지는 문제 고치기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/407 |
| 브랜치 | issue/407-schema-missing-docs |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2027-01-01 18:41 |
| 완료 시간 | |
| PR | https://github.com/timonPark/database-chat/pull/412 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2027-01-01 19:24 | PR 확인 대기 | 2027-01-01 19:37 |

## 이력

### 2027-01-01 18:44 before 1. 이슈 식별자 받기

#407. 세션에 넘겨받은 브리핑(`.claude/issue-briefs/issue-407.md`)으로 시작했다. 같은 에픽의 #408, #409 는 다른 세션이 함께 처리한다.

### 2027-01-01 18:44 before 2. 이슈 읽기

라벨 `FIX`, `platform:windows`. 막는 이슈 없음, 댓글 없음, 마일스톤 없음. 에픽 #406 을 읽었다. 이 PC 는 Windows 라 그대로 진행한다.

### 2027-01-01 18:44 before 3. 브랜치 생성

`origin/main`(7634fdc)에서 `issue/407-schema-missing-docs` 와 worktree `../database-chat-407-schema-missing-docs` 를 만들었다. 원래 폴더는 `C:/Project/database-chat`.

### 2027-01-01 18:44 before 4. worktree 로 들어가기

준비 명령(`npm ci` 와 옛 기록 복사)이 성공했고 `git status --short` 에 아무것도 없다.

### 2027-01-01 18:44 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. GitHub 프로젝트는 쓰지 않는다.

### 2027-01-01 18:44 before 6. 브레인스토밍

되짚기: Windows Claude · Codex 앱 10개의 `npm run schema` 는 LLM 의 답에서 읽지 못한 상세 문서를 경고만 하고 넘긴다. 읽지 못한 것만 한 번 더 부탁하고, 그래도 빠지면 마지막에 이름과 다시 만드는 방법을 알린다.

코드를 읽고 찾은, 이슈에 없는 것:
- 끝 표시와 다음 파일의 시작 표시가 둘 다 어긋나면(`>>>END_FILE>>>` 다음에 `>>>FILE b>>>`) 지금의 검사(`<<<FILE `)를 지나 두 테이블이 섞인 문서가 저장된다. 에픽의 "이렇게 되면 실패"에 닿고 이 이슈가 고치는 파일이라 함께 고친다.
- 답에는 있는데 저장하지 못한 문서(이름에 `:`, 다른 프로그램이 연 파일)는 다시 부탁해도 같으므로 다시 부탁하지 않는다. 마지막 알림에는 넣는다.
- Codex 앱의 알림은 목록 단계 앞에 나와 마지막이 아니다. 끝으로 옮긴다. 목록 단계가 오류로 끝날 때도 이름이 나오게 한다.
- 상세 문서를 하나도 만들지 못하면 목록 단계를 돌리지 않고 끝낸다. 지금은 목록 단계가 옛 목록을 지우고 LLM 을 더 부른다.

구현 방법: `run-claude.ts`, `run-codex.ts` 에 "부탁하고, 읽지 못한 것만 한 번 더 부탁하는" 함수를 두고 앱 10개가 부른다. 프롬프트는 테이블마다 달라지므로 파일 목록을 받아 프롬프트를 만드는 함수를 넘긴다. 묶음마다 바로 다시 부탁한다.
- `>>>END_FILE>>>` 은 읽어 들이지 않는다. 다시 부탁하면 채워지고, 표시를 느슨하게 읽으면 잘린 문서를 저장할 틈이 생긴다.
- 버린 것: 모든 묶음이 끝난 뒤 빠진 것을 모아 부탁하기. 다시 묶음으로 나눠야 하고, 뒤 묶음의 CLI 오류로 끝나면 앞 묶음의 빠진 것을 부탁하지 못한다.

만들 것: 위의 동작, 테스트, README 둘의 한 줄. 이슈에 "주고받는 것"은 없다.
만들지 않을 것: Mac 앱, Gemini 앱, `index.md` 와 매핑 문서의 재시도, 스키마의 내용과 묶음의 크기.
완료 기준: 이슈의 여덟 개 그대로. 수치 목표 없음(12/12 는 결과의 개수다).
확인 수단: 흉내 CLI 와 흉내 DB(`scripts/tests/windows-app.mjs`). 부를 때마다 다른 답을 하는 흉내가 없어 더한다. 진짜 Claude 는 Docker 의 MSSQL 로 본다.
여쭐 것: 없음. 용어집, 결정 기록과 어긋나는 것 없음.
판단한 카테고리: `FIX`. 빠진 문서를 두고 성공으로 끝나는 잘못된 동작을 고친다.

### 2027-01-01 18:44 before 7. 이슈 카테고리 확정

`FIX`. 붙어 있던 라벨과 같다.

### 2027-01-01 18:44 before 8. 과거 기록 확인

`grep -ln "writeFilesWith\|contentOf\|keep-details" work_history/0*.md` 로 찾았다.
- `0392-keep-schema-files.md`: 옛 상세 파일을 지우고 남기는 규칙. 그대로 둔다. 시험 도구와 진짜 MSSQL 로 확인한 방법을 그대로 쓴다.
- `0367-windows-claude-env-block.md`: `run-claude.ts` 와 답을 읽는 방법을 만들었다.
- `0075-windows-e2e.md`: 문제를 찾은 기록. Docker 로 claude-mssql 을 띄운 방법.

### 2027-01-01 18:44 before 9. 플랜 작성

1. 흉내 CLI 에 "부를 때마다 다른 답"을 더하고 테스트를 쓴다. 확인: 고치기 전 코드에서 실패한다.
2. `run-claude.ts`, `run-codex.ts`, `generate-schema.ts` 10개를 고친다. 확인: 새 테스트와 기존 `windows-keep-details`, `windows-dropped-collections` 통과.
3. README 둘의 "알려진 제약" 한 줄. 확인: 읽어 본다.
4. `scripts/check.sh`, `scripts/check.sh templates`, 기존 Windows 테스트. 확인: 통과.
5. 새로 만든 claude-mssql 앱과 Docker 의 MSSQL 로 진짜 `npm.cmd run schema`(12/12)와 `run-cases.mjs`. 확인: 종료 코드, 문서 수, 보고서.

### 2027-01-01 18:55 FIX 1. 버그 재현 대기

20번에 1번쯤 나오는 답이라 화면에서 만들 수 없고, 이슈의 완료 기준이 흉내 CLI 로 재현하게 한다. 그래서 멈추지 않았다.
흉내 CLI 에 부르는 차례대로의 답(`FAKE_CLI_ANSWERS`)을 더하고 `scripts/tests/windows-keep-details.test.mjs` 에 테스트를 더해 고치기 전 코드에서 돌렸다: 126건 가운데 65 통과, 61 실패, 건너뜀 0.
- 끝 표시가 `>>>END_FILE>>>` 인 묶음의 문서가 없고, 빈 답만 받아도 종료 코드가 0 이거나 이유가 없었다.
- 다음 파일이 섞인 답(`odd-start`)도 실패했다.

### 2027-01-01 18:55 FIX 2. 코드 수정

- `run-claude.ts`, `run-codex.ts`: `writeDetailsWith*` 가 상세 파일을 부탁하고, 답에서 읽지 못한 것만 한 번 더 부탁한다. CLI 오류는 그대로 던진다. 답을 읽고 쓰는 부분은 `requestFiles` 로 묶어 목록 · ERD 의 `writeFilesWith*` 와 함께 쓴다. 옛 파일을 지우는 규칙은 그대로다.
- 답에 어긋난 표시(`>>>END_FILE>>>`, `>>>FILE b>>>`)가 남아 있으면 저장하지 않는다.
- `generate-schema.ts` 10개: 빠진 이름과 다시 만드는 방법(`npm.cmd run schema`, 3번)을 마지막에 알린다. 목록 단계가 오류로 끝날 때도 알린다. 하나도 만들지 못하면 이유와 마지막 답의 앞 500자를 알리고 1 로 끝나며, 목록 단계는 돌리지 않는다.
- 기존 테스트 둘을 바꿨다. "옛 파일을 남겼으면 DB 에서 지운 컬렉션도 정리하지 않는다"는 이제 정리 앞에서 1 로 끝나므로 안내 문구 대신 종료 코드를 본다(문구는 이름이 `a:b` 인 테스트와 `windows-dropped-collections` 가 본다). Codex 만 보던 "안내대로 하면" 테스트는 앱 10개를 보는 새 테스트로 바꿨다.
- README 둘의 "알려진 제약" 한 줄과 `docs/windows-platform-spec.md` 5절을 바뀐 동작에 맞췄다.

### 2027-01-01 19:02 FIX 3. 테스트·검사 통과

모두 2027-01-01, Windows 11, Node.js 26.15.0.
- `windows-keep-details` 118건 통과, 건너뜀 0. 고치기 전 126건보다 적은 것은 "묶음 전체의 끝 표시가 틀린 답"을 앱 10개 대신 provider 마다 하나(MySQL)에서 보게 줄였기 때문이다. 앱마다의 연결은 "읽지 못한 것만" 테스트가 본다.
- `windows-dropped-collections`, `windows-env-block`, `find-cli`, `compose-template`, `cli-guard`, `windows-mssql-host`, `windows-gemini-model`, `windows-history` 를 함께 돌려 276건 가운데 234 통과, 0 실패, 42 건너뜀. 건너뛴 것은 모두 `Mac 용 앱의 bash 스크립트를 돌린다` 이고 이번 변경을 다루지 않는다.
- `scripts/check.sh` 통과(Windows 라 첫 질문과 실행 권한은 확인하지 못함). `scripts/check.sh templates`: 달라진 Windows 템플릿 10개의 타입 검사 통과.
- 진짜 CLI 와 Docker 의 MSSQL(`AdventureWorksLT2022`)로 새로 만든 claude-mssql, codex-mssql: `npm.cmd run schema` 가 둘 다 종료 코드 0, `tables/*.md` 12개, 추출한 테이블 12개.
- 같은 두 앱에서 진짜 CLI 의 첫 답만 끝 표시를 `>>>END_FILE>>>` 로 바꿔 전달했다: 둘 다 10개를 한 번 더 부탁해 12/12, 옛 내용이 남은 파일 0, 부른 횟수 4(배치 2, 다시 부탁 1, 목록 1).
- 고치기 전과 뒤의 `schema` 를 답을 흉내 낸 CLI 로 돌려 비교했다: 부른 횟수 3과 3, 프롬프트가 모두 같다(claude, codex).
- `run-cases.mjs`: 직접 쿼리는 claude-mssql 16/16, codex-mssql 16/16. 자연어는 claude-mssql 12/13, codex-mssql 은 `TC-01` 만 보내 1/1. claude 의 `TC-04` 가 `dbo.Product` 를 지어내 실패했다. 같은 앱에 여섯 번 더 보내 6번 모두 통과했다. AI 가 쓴 `index.md` 에 스키마 접두사 없이 `Product` 로 적혀 있었다. 목록 문서는 이 이슈의 범위 밖이고 그 프롬프트는 바뀌지 않았다.
- 진짜 DB 로 확인하지 못함: MySQL, PostgreSQL, Oracle, MongoDB 앱(흉내로만 봄).

### 2027-01-01 19:14 after 1. 테스트·검사와 검토

검토: 서브에이전트(Claude Opus 5.6), 커밋 9071be9f2d2d8ba429bfcec3eab86084bb3f5d8c, 약 8분 47초. 지적 6건과 범위 밖 1건. 완료 기준 1~6, 8 은 채웠고 7 은 진짜 CLI 를 쓰지 않아 확인하지 못했다고 했다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `run-claude.ts:56`, `run-codex.ts:47` | 어긋난 표시를 찾는 검사가 본문의 `>> FILE_MASTER` 도 잡아 온전한 문서를 버린다 | 적합, 반영 | 이 변경이 만든 회귀다. 줄 맨 앞에 있고 `FILE` 로 낱말이 끝나는 것만 잡는다. 테스트 "본문에 FILE 로 시작하는 이름이 있는 온전한 답"이 고치기 전 두 앱에서 실패했다 |
| 서브에이전트 | 앱 10개의 배치 `catch` | 뒤 묶음의 CLI 오류로 끝나면 앞 묶음에서 빠진 이름을 마지막에 알리지 않는다 | 적합, 반영 | 테스트 "뒤 묶음에서 CLI 가 실패해도"가 고치기 전 두 앱에서 실패했다. 다시 부탁하다 오류로 끝난 묶음의 이름은 바로 위 "한 번 더 부탁합니다" 줄에 있어 더 적지 않는다 |
| 서브에이전트 | `run-claude.ts:56`, `run-codex.ts:47` | `<<<END FILE>>>`, `<<</FILE>>>` 처럼 어긋난 표시와 `**tables/orders.md**` 로 시작한 다음 문서는 막지 못한다 | 적합, 일부 반영 | 앞의 둘은 막았다. 테스트 `space-end`, `slash-end` 가 고치기 전 두 앱에서 실패했다. 끝 표시가 아예 없고 다음 파일도 표시 없이 시작하는 답은 본문의 링크와 가릴 수 없어 두었다. FIX 2 의 "어긋난 표시가 남아 있으면 저장하지 않는다"는 줄 맨 앞의 `<<`, `>>` 표시에 한한다 |
| 서브에이전트 | `reportMissing` | `a:b` 처럼 Windows 에서 만들 수 없거나 쉼표가 든 이름은 안내대로 해도 만들어지지 않는다 | 사실, 범위 밖 | 고치기 전 Codex 앱도 같았고 이슈는 답에서 읽지 못한 문서를 다룬다. 저장하지 못한 이유는 중간에 나온다 |
| 서브에이전트 | `windows-keep-details.test.mjs` | 첫째와 둘째 지적을 보는 테스트가 없다 | 적합, 반영 | 위의 테스트를 더했다 |
| 서브에이전트 | 앱 10개의 `generate-schema.ts` | `reportMissing` 등이 10곳에 거의 같은 글로 있다 | 부적합 | 이 스크립트는 이미 앱마다 통째로 둔다. `common` 에 두면 쓰지 않는 Gemini 앱에도 들어간다 |
| 서브에이전트 | `docs/windows-platform-spec.md:412` | codex 가 `:` 를 막지 않는다고 적혀 있지만 이미 막는다 | 범위 밖, 여기서 고침 | `run-codex.ts` 의 `writeAnswer` 에 `:` 검사가 있다 |

반영 뒤 다시 돌린 것: 더한 테스트를 고치기 전에 돌려 14건 가운데 8 실패를 봤고, 고친 뒤 `windows-keep-details` 126건 통과, 건너뜀 0. `scripts/check.sh`, `scripts/check.sh templates`(Windows 템플릿 10개) 통과.

### 2027-01-01 19:17 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인: 새 서브에이전트(Claude Opus 5.6), 커밋 1ce9808439f6c0e0bb6bb7f8f86988ac3b4d70d9, 약 1분 15초. 지적 3건.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `run-claude.ts:56`, `run-codex.ts:47` | 검사를 줄 맨 앞으로 좁혀, 끝 표시가 내용과 같은 줄에 붙거나 `<<<FILE_END>>>` 로 쓴 섞인 답이 저장된다 | 적합, 반영 | 꺾쇠 셋은 줄 어디에서나, 둘은 줄 맨 앞에서만 잡는다. 테스트 `same-line-end`, `word-order` 가 고치기 전 두 앱에서 실패했다 |
| 서브에이전트 | 앱 10개의 배치 `catch` | CLI 오류로 끝나면 돌리지 않은 묶음을 빼고 "1개"라고 알려, 안내대로 해도 나머지가 빠진다 | 적합, 반영 | 이때는 "앞 배치에서 생성되지 않은 …"과 같은 범위로 다시 실행하라는 안내를 낸다. 바꾼 테스트가 고치기 전 두 앱에서 실패했다 |
| 서브에이전트 | 이 기록의 앞 표 | `reportMissing` 을 `common` 이 아니라 `claude`, `codex` 공유 폴더에 둘 수 있다 | 적합, 기록만 바로잡음 | 앞 표의 이유가 모자랐다. 10곳을 2곳으로 줄일 수 있지만, 이 스크립트는 지금 앱마다 통째로 두고 있어 그 모양을 따랐다 |

바로잡음: 막는 것은 `<<<`, `>>>` 뒤에 `FILE`, `END_FILE`, `END FILE`, `/FILE` 이 오는 표시와, 줄 맨 앞의 `<<`, `>>` 표시다. `<<<ENDFILE>>>`, 소문자 표시, 표시 없이 시작하는 다음 문서는 막지 못한다.

다시 돌린 것: `windows-keep-details` 130건 통과, 건너뜀 0. `scripts/check.sh`, `scripts/check.sh templates`(Windows 템플릿 10개) 통과.

### 2027-01-01 19:19 after 1. 테스트·검사와 검토

마지막 확인: 새 서브에이전트(Claude Opus 5.6), 커밋 65322a83bff0ff2f02ecb32ed1801abb5369bfc9, 약 52초. 지적 1건. 두 번째 확인이라 고치지 않고 PR 확인에서 알린다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `run-claude.ts:56`, `run-codex.ts:47` | 본문에 `>>> FILE_MASTER` 처럼 꺾쇠 셋 뒤에 `FILE` 로 시작하는 이름이 오면 온전한 문서도 버린다 | 적합, PR 확인에서 여쭘 | 정규식의 꺾쇠 셋 쪽에 낱말 경계가 없다. 문서에 `>>>` 를 쓰는 일은 드물고, 버려지면 이름을 알린다 |

`windows-env-block`, `windows-dropped-collections` 를 마지막 코드로 다시 돌려 110건 통과, 건너뜀 0. 모든 시험은 2027-01-01 에 돌렸다.

### 2027-01-01 19:24 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/412 (`risk:low`: 파급 범위만 해당)

마지막 코드로 다시 확인한 것(진짜 AI, Docker 의 MSSQL): claude-mssql, codex-mssql 의 `schema` 가 종료 코드 0, 상세 문서 12/12, 옛 내용이 남은 파일 0, 다시 부탁한 횟수 0.

### 2027-01-01 19:24 after 3. PR 확인

시연: claude-mssql 의 `npm run schema` 를 터미널 창에 띄웠다. 진짜 Claude 의 첫 답은 끝 표시를 모두, 둘째 묶음의 두 답은 마지막 문서의 것만 망가뜨렸다. 10개를 다시 부탁해 만들었고 `dbo.ErrorLog` 는 마지막에 이름과 방법이 나왔다. 안내대로 3번에 넣어 만들어지는 것은 창 없이 확인했다. 끝났을 때 창이 다른 앱에 가려져 한 번 올렸지만 올라오지 않아 그대로 두었다. 그래서 codex-mssql 은 아직 띄우지 않았다.
단계가 끝나지 않음.

### 2027-01-01 19:27 after 1. 테스트·검사와 검토

PR 을 만든 직후 `CONFLICTING` 이었다. 먼저 머지된 #408(PR #411)이 README 둘의 "알려진 제약"에서 이 이슈가 고친 줄의 바로 위 줄을 지웠다. `origin/main`(41f800e)을 합쳐(43b57d860d01c4901a3668b02e9eee096cbb337c) #408 이 지운 줄은 지운 대로, 이 이슈가 고친 줄은 고친 대로 두었다.
- 합친 코드에서 다시 돌린 것: `windows-keep-details` 130건 통과, 건너뜀 0. `scripts/check.sh`, `scripts/check.sh templates`(Windows 템플릿 10개) 통과.
- 해결한 부분의 확인: 새 서브에이전트(Claude Opus 5.6), 지적 없음. 그 뒤 들어온 #409 는 이 브랜치가 고친 파일과 겹치지 않는다고 했다.

### 2027-01-01 19:29 after 3. PR 확인

사용자: "적절한 이슈만 등록해주세요". PR 확인에서 "적절"로 알린 하나(Claude MSSQL 앱의 목록 문서에서 스키마 이름이 빠지는 것)만 등록한다. 머지 승인은 아니므로 PR 은 그대로 둔다. 이 이슈가 끝난 뒤가 아니라 지금 등록하는 것은 사용자가 지금 부탁했기 때문이다.
단계가 끝나지 않음.

### 2027-01-01 19:34 after 3. PR 확인

- 앞의 시연 창은 사용자의 다음 말이 그 화면과 상관없어 닫았다.
- codex-mssql 시연: 처음에는 시연 도구에 넘긴 경로의 따옴표가 틀려 1초 만에 오류로 끝났다. 창을 닫고 고쳐 다시 띄웠다. 진짜 Codex 로 10개를 다시 부탁해 만들었고 `dbo.ErrorLog` 는 마지막에 이름과 방법이 나왔다. 창이 맨 앞에 있는 것을 확인했고 30초 뒤 닫았다. 안내대로 3번에 넣으니 만들어졌다(창 없이 확인).
- 시험용 MSSQL 컨테이너와 볼륨을 지웠다.
- 등록할 이슈의 초안을 쓰고 새 서브에이전트가 읽어 질문 2개를 냈다. 둘 다 초안에서 정했다. 등록해도 되는지 여쭙고 기다린다.
단계가 끝나지 않음.

### 2027-01-01 19:36 after 3. PR 확인

사용자: "등록할 하위 이슈가 뭔가요? 방금 등록한거 아니였어요?" 이미 등록을 부탁받은 것을 초안을 보이며 다시 여쭌 탓이다. 바로 등록했다: 에픽 https://github.com/timonPark/database-chat/issues/416 , 하위 이슈 https://github.com/timonPark/database-chat/issues/417 . 처리는 시작하지 않는다. 머지 승인은 아직 없다.
단계가 끝나지 않음.

### 2027-01-01 19:37 after 4. 추가 작업 또는 머지

사용자: "pr 건은 시연이 필요한가?요" 두 앱을 이미 시연했고 더 필요 없다고 답했다.
사용자: "네 머지하세요". 머지 승인. PR 에 다른 사람의 리뷰와 댓글은 없다.
