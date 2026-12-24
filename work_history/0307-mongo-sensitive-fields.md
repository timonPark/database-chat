# #307 Mac MongoDB 에서 비밀번호로 보이는 필드 숨기기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/307 |
| 브랜치 | issue/307-mongo-sensitive-fields |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 12:25 |
| 완료 시간 | 2026-12-24 16:40 |
| PR | https://github.com/timonPark/database-chat/pull/332 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 12:42 | PR 확인 대기 | 2026-12-24 16:38 |

## 이력

### 2026-12-24 12:25 before 1. 이슈 식별자 받기

사용자가 열린 Mac 이슈 가운데 "병렬 가능한것만 진행해주세요"라고 했다. 새로 시작할 수 있는 것은 307번 하나다. 함께 확인하는 PR #325(#318), #326(#320)은 각자의 worktree 에서 다룬다.

### 2026-12-24 12:25 before 2. 이슈 읽기

OPEN, 라벨 FIX, 막는 이슈 없음, 댓글 없음. 부모는 에픽 #305. #311 이 이 이슈를 기다린다.

### 2026-12-24 12:25 before 3. 브랜치 생성

`origin/main`(fbce993)에서 `issue/307-mongo-sensitive-fields` 를 만들었다. 원래 폴더는 `/Users/2309-n0018/Project/database-chat`(main).

### 2026-12-24 12:25 before 4. worktree 로 들어가기

준비 명령(`npm ci`, 예전 기록 복사)이 성공했고 `git status --short` 가 비었다. macOS, Node v24.22.1.

### 2026-12-24 12:25 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-24 12:25 before 6. 브레인스토밍

- 읽은 것: 이슈, `CLAUDE.md`, `GLOSSARY.md`, `docs/adr/` 넷의 제목(닿는 결정 없음), Mac MongoDB 셋의 `server.ts`(claude 는 조회·채팅·내보내기 전체, 나머지는 안전 검사 부분의 차이 비교와 CLI 호출 부분), `build-columns.ts`, `load-schema-index.ts`, `claude-mysql` 의 `isSensitiveColumn`.
- 되짚기: 지금은 `password`, `passHash` 두 이름을 projection 과 `$unset` 으로 DB 에 빼 달라고 한다. 이름이 다르거나 중첩된 필드는 막지 못한다.
- 구현 방법: DB 가 준 결과를 서버가 이름 기준으로 모든 깊이에서 걷어 낸다. 필드 이름을 미리 알 수 없으므로 projection 과 `$unset` 으로는 할 수 없다. 판정(`isSensitiveField`)과 걷어 내는 함수(`stripSensitiveFields`)는 `build-columns.ts` 에 두고 세 템플릿이 같은 파일을 쓴다. `$unset` 은 필요 없어져 뺀다.
- 지켜야 할 것: `{name:1, password:0}` 처럼 섞인 projection 은 MongoDB 가 거절하므로, 포함 projection 에서 민감 필드를 지우는 지금 동작은 남긴다. ObjectId, Date, Decimal128 은 그대로 지난다.
- 만들 것(내놓는 것): 판정 기준과 그것을 쓰는 `build-columns.ts`. 만들지 않을 것: Windows 템플릿(#308), 집계에서 다른 이름으로 바꿔 내보낸 값, `*.md` 파일 수정.
- 완료 기준: 이슈의 다섯. 확인 수단: 가짜 DB·가짜 CLI 로 서버를 띄우는 새 테스트, 임시 MongoDB 컨테이너와 CLI 로 새로 만든 프로젝트, `run-cases.mjs`. 사용자의 DB 에는 쓰지 않는다.
- 카테고리: FIX. 여쭐 것 없음.

### 2026-12-24 12:25 before 7. 이슈 카테고리 확정

FIX. 붙어 있던 라벨과 같다.

### 2026-12-24 12:25 before 8. 과거 기록 확인

`민감`, `isSensitiveColumn`, `227` 로 찾았다. #227 은 이슈 기록이 없고 커밋 e3efd01 에 있다. 판정식을 그대로 가져온다. 테스트 구조는 `0317-windows-select-into.md` 의 `scripts/tests/select-into.test.mjs` 를 따른다.

### 2026-12-24 12:25 before 9. 플랜 작성

1. `scripts/tests/mongo-sensitive-fields.test.mjs` 를 쓴다. 확인: 고치기 전에 실패한다.
2. 세 템플릿의 `build-columns.ts` 와 `server.ts` 를 고친다. 확인: 같은 테스트가 통과하고 `build-columns.ts` 셋이 같다.
3. `scripts/check.sh && scripts/check.sh templates`. 확인: 통과.
4. 임시 MongoDB 와 CLI 로 만든 프로젝트로 조회와 엑셀을 확인하고, `run-cases.mjs` 를 돌린다. 확인: 민감 필드가 없고 케이스 결과가 전보다 나빠지지 않는다.

### 2026-12-24 12:27 FIX 1. 버그 재현

테스트로 재현했다(화면에서 따로 재현할 것이 없어 멈추지 않음). `node --test scripts/tests/mongo-sensitive-fields.test.mjs`, macOS, Node v24.22.1: 18건 중 18 실패, 건너뜀 0. 결과에 `+ passwordHash: 'leaked-value'`, `+ client_secret`, `+ pwd` 등이 맨 위, `user`, `accounts` 배열 안에 모두 나왔다. 가짜 DB 는 projection 과 `$unset` 을 적용하지 않으므로, 고치기 전 실제 DB 에서는 맨 위의 `password`, `passHash` 만은 빠진다.

### 2026-12-24 12:27 FIX 2. 코드 수정

세 템플릿에 같은 변경을 했다. `build-columns.ts` 에 `isSensitiveField` 와 `stripSensitiveFields` 를 두고(셋의 md5 가 같다), `server.ts` 의 찾기·집계·내보내기 결과를 거기에 통과시킨다. 채팅과 엑셀 자동 승격은 같은 함수의 결과를 쓴다. 필드 목록과 프롬프트의 제외 안내도 같은 기준이다. 쓰지 않게 된 `SENSITIVE_FIELDS`, `withSensitiveFieldsUnset` 은 지웠다.
같은 테스트: 18건 중 18 통과, 건너뜀 0.

### 2026-12-24 12:33 FIX 3. 테스트·검사 통과

macOS, Node v24.22.1 에서 돌렸다.
- `scripts/check.sh`: 통과. `scripts/check.sh templates`: MongoDB 셋 모두 통과(TS7016 0건).
- 실제 확인: CLI 로 새로 만든 앱 셋을 임시 MongoDB 8.0 컨테이너에 붙였다. 민감 필드 9종을 맨 위, 중첩 문서, 배열 안에 넣은 문서 2건으로 찾기 3가지, 집계 3가지(`$lookup` 포함), 엑셀 3개를 봤다. 앱마다 9가지 모두 민감 값이 없고 건수와 `secretary`, `passport` 는 그대로였다. 컨테이너는 지웠다.
- `run-cases.mjs --db mongodb`(사용자의 `sample_data` 를 읽기만 함. Schema Index 는 원래 폴더의 `claude-mongodb` 것): codex 19건 중 19 통과. claude 18 통과, 1 확인 필요(TC-03). gemini 직접 조회 11건 중 11 통과, 자연어 8건은 기본 모델 `gemini-3.8-flash-medium` 을 agy 1.6.3 이 모른다고 해 모두 실패했고, `.env` 의 모델을 `gemini-4-hydrogen-medium` 으로 바꿔 다시 돌려 8건 중 8 통과.
- TC-03: LLM 이 projection 없이 조회하면 `mflix_users.md` 에 없는 `preferences` 가 나와 `partial` 이 된다. 같은 질문을 고치기 전과 뒤의 claude 앱에 12번씩 보내 둘 다 4번씩 나왔다(고치기 전의 나머지 1번은 되묻기). 이 수정과 무관하다. 그 전에 TC-03 만 5번씩 돌렸을 때는 고치기 전 1번, 뒤 3번이었다.
기록에 따르면 2026-10-10 에는 셋 모두 19건 중 19 통과였다.

### 2026-12-24 12:33 after 1. 테스트·검사와 검토

검사 결과는 FIX 3 과 같다. 내놓는 것: 판정 기준과 그것을 쓰는 `build-columns.ts` 가 세 템플릿에 같은 내용으로 있다. 지운 이름 `SENSITIVE_FIELDS`, `withSensitiveFieldsUnset` 은 `CLAUDE.md`, `README.ko.md`, `docs/test-cases/README.md` 에 없다.
단계가 끝나지 않음. 독립 검토가 남았다.

### 2026-12-24 12:38 after 1. 독립 검토와 반영

검토한 커밋: bf27a75438bdca31161dd1cc24d4565b21fe0069. 새 서브에이전트(Claude Opus 5.6), 147초. 지적 7개(중간 3, 낮음 4): 6개 반영, 1개 범위 밖.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | build-columns.ts `isSubdocument` | DBRef 와 Code 안의 민감 필드가 남는다 | 적합, 반영 | 테스트 문서에 둘을 더해 `leaked-value` 가 나오는 실패를 본 뒤 고쳤다 |
| Claude Code | server.ts 시스템 프롬프트 | 제외 안내가 판정 기준과 다르다(`secretary` 도 걸리게 읽힌다) | 적합, 반영 | 판정 기준대로 적었다. 테스트가 먼저 실패했다 |
| Claude Code | server.ts `buildCollectionGuide` | `collection-mapping.md` 의 "주요 필드"에 적힌 민감 필드 이름은 프롬프트에 들어간다 | 사실, 범위 밖 | 이슈는 `collections/*.md` 로 만드는 필드 목록만 정했다. 값이 아니라 이름이다. PR 확인에서 알린다 |
| Claude Code | server.ts `applyProjectionSecurity` | 민감 필드만 고르면 전체 필드 조회가 된다 | 적합, 반영 | 포함(1)은 남기고 제외(0)만 지운다. 테스트가 먼저 실패했다 |
| Claude Code | build-columns.ts `isSensitiveField` | `pass.hash` 를 `passhash` 로 본다 | 적합, 반영 | 점을 남긴다. 테스트가 먼저 실패했다 |
| Claude Code | 이 기록 before 2 | 기다리는 이슈는 #311 과 #308 둘이다 | 적합, 반영 | 이 줄로 바로잡는다 |
| Claude Code | 이 기록 FIX 3 | TC-03 비교와 임시 DB 확인의 보고서가 파일로 없다 | 적합, 반영 | 둘 다 명령의 출력으로만 봤고 파일로 남기지 않았다. 이 줄로 밝힌다 |

더한 테스트를 고치기 전에 돌렸다: 21건 중 18 실패, 3 통과. 고친 뒤: 21건 중 21 통과, 건너뜀 0. `scripts/check.sh templates` 통과. `build-columns.ts` 셋의 md5 는 같다.

### 2026-12-24 12:40 after 1. 반영 뒤 실제 확인

macOS, Node v24.22.1. 반영한 템플릿으로 앱 셋을 CLI 로 다시 만들었다.
- 임시 MongoDB 8.0: 문서에 DBRef 와 Code(scope)도 넣어 FIX 3 과 같은 9가지를 다시 봤다. 세 앱 모두 민감 값이 없고 건수, `secretary`, `passport` 는 그대로였다. 컨테이너는 지웠다.
- `run-cases.mjs --db mongodb`: claude, codex, gemini 각각 19건 중 19 통과. gemini 는 `.env` 의 모델을 `gemini-4-hydrogen-medium` 으로 바꿔 돌렸다.
- `scripts/check.sh`: 통과.

### 2026-12-24 12:41 after 1. 뒤에 바뀐 것의 확인

새 서브에이전트(Claude Opus 5.6)가 `git diff bf27a75438bdca31161dd1cc24d4565b21fe0069` 와 #318, #320 의 기록 변경을 확인했다. 걸린 시간은 받지 못했다. 코드 지적 없음, 이 기록의 지적 2개(낮음): 모두 적합, 여기서 바로잡는다.
- 프롬프트 안내 문구의 단언은 "먼저 실패했다"가 아니었다. 같은 테스트가 앞줄의 필드 목록에서 먼저 멈췄다. 세 템플릿의 문구만 옛것으로 잠시 되돌려 돌리니 21건 중 3 실패했고, 셋 모두 그 단언(231행)이었다. 복사해 둔 파일로 되돌리고 `cmp` 로 같은 것을 봤다.
- 임시 DB 확인에서 `passport` 는 조회 6가지에서만 봤고 엑셀 3가지에서는 `secretary` 만 봤다. 이름이 응답에 있는지만 봤고 값은 비교하지 않았다. 값은 가짜 DB 테스트의 조회와 내보내기 응답에서 비교한다.

### 2026-12-24 12:42 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/332 를 만들었다(라벨 FIX, risk:medium). 바뀐 파일이 워크플로의 `paths` 에 들지 않아 CI 는 돌지 않는다.

### 2026-12-24 16:38 after 3. PR 확인

사용자: "Mac 만 검토할께요 화면 검증 가능해요?", "하나씩 하세요 시연은", "하나씩 시연해보시죠"
PR 세 개의 앱을 한꺼번에 준비하려다 사용자가 멈춰, #332 하나만 시연했다.
- 준비: 사용자의 샘플 DB 에는 민감 필드가 `password` 뿐이라 차이가 보이지 않는다. 가짜 회원 3명을 넣은 임시 MongoDB 8.0 컨테이너에 고치기 전과 뒤의 claude 앱을 하나씩 붙였다. 사용자의 DB 는 쓰지 않았다.
- 브라우저에서 두 화면에 `회원 전체 목록을 모든 필드로 보여줘` 를 넣었다. 고치기 전은 `passwordHash`, `user_password`, `client_secret` 이 화면과 엑셀에 나왔고, 고친 뒤는 둘 다에서 빠졌다. `account` 안의 `login_pwd` 는 채팅 응답 데이터에서만 비교했다. `passport`, `secretary` 는 그대로 나왔다.
- 고친 뒤 화면의 첫 시도는 질문이 전송되지 않았다. 서버 로그에 요청이 없었고 다시 누르니 됐다. 화면이 다 뜨기 전에 자동 입력이 눌린 것으로 보인다(확인하지 못함). `public/index.html` 은 두 앱이 같다.
- 범위 밖: 엑셀의 `_id` 와 `account` 칸이 비어 있다. 고치기 전도 같다. 이슈로 만들 것을 추천했다.
사용자: "네 머지해주세요" (PR #332 하나에 대한 승인)

### 2026-12-24 16:40 after 4. 머지

`MERGEABLE` 을 본 뒤 스쿼시 머지했다. 머지 커밋 dad2febf8a611e2290274d8ad792d5739cc7e574. CI 는 `paths` 에 들지 않아 실행되지 않았다. 시연용 앱 둘과 임시 컨테이너는 껐다.

### 2026-12-24 16:40 after 5. 회고

겪은 일:
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자가 세 앱을 한꺼번에 준비하는 것을 멈춤, 화면 입력을 사용자에게 부탁함: 제안 1, 실수 문제집 항목 35
- 반영하지 않은 지적(`collection-mapping.md` 의 민감 필드 이름): PR 확인에서 알림
- Gemini 기본 모델을 agy 1.6.3 이 몰라 다시 돌림: PR 확인에서 알림
- 엑셀의 `_id`, `account` 빈칸: PR 확인에서 알림
- 시연의 첫 전송이 되지 않아 다시 함: 올리지 않음, 한 번뿐이고 원인을 확인하지 못했다
- 이슈 브랜치의 upstream 이 `origin/main` 으로 잡혀 있어 고침: 이 이슈에서 고침. `main` 에는 푸시하지 않았다
- 기록의 틀린 표현 둘: 이 이슈에서 고침, 실수 문제집 항목 36

제안:
1. 안내 문서: 시연은 직접 입력까지 하고, 준비도 시연도 PR 하나씩 한다
   - 겪은 일: after 3. 위의 두 번째 줄. 앱을 띄운 뒤 두 화면에 질문을 넣어 달라고 부탁한 것은 after 3 항목에 적지 않아 여기 적는다
   - 고칠 곳: `CLAUDE.md` 의 "소통" 절에 한 줄: "시연은 화면에 입력하는 것까지 직접 해서 결과를 보인다. PR 이 여럿이면 준비도 시연도 하나씩 한다(사용자가 함께 보자고 하면 예외)."
   - 이미 막는가: 아니다. #335 의 줄은 설정과 뒷정리만 말한다
   - 환경 탓인가: 그렇다. after 3 은 서버를 띄워 볼 수 있다고 알리라고만 한다
   - 되풀이되는가: 그렇다. 실수 문제집 17, 33번, 그리고 사용자가 말로 바로잡음
   - 적절: 새 서브에이전트의 반박을 버텼다. 입력을 부탁한 일은 막았을 것이고 드는 비용은 한 줄이다. "준비도"와 예외는 반박을 받아 더했다

올리지 않는 것:
- 시연의 첫 전송 실패: 되풀이될 근거가 없다
- 기록의 틀린 표현: 내 실수. 이미 있는 규칙대로 했으면 생기지 않았다

### 2026-12-24 16:40 after 6. 최종 기록

결과: 새로 만드는 Mac MongoDB 앱 셋의 화면, 채팅 결과, 엑셀에서 비밀번호로 보이는 필드가 모든 깊이에서 빠진다. PR #332 로 머지했다. 에픽 #305 에는 #308, #309 가 열려 있어 닫지 않는다. #311 과 #308 을 시작할 수 있다.
