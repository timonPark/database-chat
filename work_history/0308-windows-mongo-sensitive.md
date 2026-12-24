# #308 Windows MongoDB 에서 비밀번호로 보이는 필드 숨기기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/308 |
| 브랜치 | issue/308-windows-mongo-sensitive |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 17:39 |
| 완료 시간 | 2026-12-24 18:37 |
| PR | https://github.com/timonPark/database-chat/pull/342 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 17:41 | 브레인스토밍 질문: 임시 MongoDB 를 내려받아도 되는지 | 2026-12-24 17:43 |
| 2026-12-24 18:32 | PR 확인 대기 | 2026-12-24 18:34 |

## 이력

### 2026-12-24 17:39 before 1. 이슈 식별자 받기

메인 세션이 만든 `.claude/issue-briefs/issue-308.md` 로 308번을 받았다.

### 2026-12-24 17:39 before 2. 이슈 읽기

OPEN, 라벨 FIX, 댓글 없음, 마일스톤 없음. 부모는 에픽 #305. 막는 이슈 #307 은 CLOSED.

### 2026-12-24 17:39 before 3. 브랜치 생성

`origin/main`(4e7edee23a50fca9fa0a10a6f5628dad1ea06c69)에서 `issue/308-windows-mongo-sensitive` 를 만들었다. 원래 폴더는 `C:/Project/database-chat`(main).

### 2026-12-24 17:39 before 4. worktree 로 들어가기

준비 명령(`npm ci`, 예전 기록 복사)이 성공했고 `git status --short` 가 비었다. Windows 11, Node v26.15.0.

### 2026-12-24 17:39 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-24 17:43 before 6. 브레인스토밍

- 읽은 것: 이슈, `CLAUDE.md`, `GLOSSARY.md`, `docs/adr/` 넷의 제목(닿는 결정 없음), `docs/test-cases/README.md` 의 앞부분, `docs/windows-platform-spec.md` 의 제목, `0307-mongo-sensitive-fields.md`, #307 의 커밋, Windows MongoDB claude 의 `server.ts` 와 `build-columns.ts` 전체, codex 와 gemini 는 CLI 를 띄우는 부분과 민감 필드에 관한 줄.
- 되짚기: 지금은 `password`, `passHash` 두 이름만 projection 과 `$unset` 으로 뺀다. 이름이 다르거나 중첩된 필드는 화면과 엑셀에 나온다.
- 구현 방법: #307 의 방법을 그대로 옮긴다. DB 가 준 결과를 서버가 이름 기준으로 모든 깊이에서 걷어 낸다. `build-columns.ts` 는 Windows 것과 Mac 것의 차이가 #307 의 변경뿐이라 Mac 것과 같은 내용이 된다(줄 끝은 CRLF 로 둔다).
- Mac 과 다른 점: Windows 앱에는 세션, 필드 목록 프롬프트, 서버가 만드는 엑셀이 없다. 엑셀은 브라우저가 `/db-export` 의 데이터로 만들므로 그 응답을 막으면 된다.
- 테스트: 새 파일로 만든다. Mac 테스트는 셔뱅으로 만든 가짜 CLI 를 쓰는데 Windows 에서는 실행되지 않는다. 이 PC 에서 돌리니 21건 중 16 통과, 5 실패였다(모두 채팅이나 시스템 프롬프트 시험). Mac 테스트를 고치면 여기서 확인할 수 없어 건드리지 않는다.
- 만들 것(내놓는 것): 없음(이슈에 "없음"). 세 Windows 템플릿의 `server.ts`, `build-columns.ts` 와 테스트를 고친다. 만들지 않을 것: Mac 템플릿, 집계에서 다른 이름으로 바꿔 내보낸 값, `*.md` 파일 수정.
- 완료 기준: 이슈의 다섯. 확인 수단: 가짜 DB·가짜 CLI 로 서버를 띄우는 새 테스트, 임시 MongoDB 와 CLI 로 새로 만든 앱, `run-cases.mjs`(사용자의 DB 는 조회만). 이 PC 에 MongoDB 가 없어 8.0 압축 파일을 내려받아도 되는지 여쭸다.
- 사용자: "내려받아 쓰기" (임시 폴더에서 잠깐 띄우고 끝나면 지운다)
- 카테고리: FIX.

### 2026-12-24 17:43 before 7. 이슈 카테고리 확정

FIX. 붙어 있던 라벨과 같다.

### 2026-12-24 17:43 before 8. 과거 기록 확인

`민감`, `isSensitive`, `SENSITIVE` 로 찾았다: `0307-mongo-sensitive-fields.md`. 받은 검토 지적(DBRef 와 Code 안의 필드, `pass.hash`, 민감 필드만 고른 projection, 제외 안내 문구)을 처음부터 테스트에 넣는다.

### 2026-12-24 17:43 before 9. 플랜 작성

1. `scripts/tests/windows-mongo-sensitive-fields.test.mjs` 를 쓴다. 확인: 고치기 전에 실패한다.
2. 세 템플릿의 `build-columns.ts` 와 `server.ts` 를 고친다. 확인: 같은 테스트가 통과하고 `build-columns.ts` 셋이 같으며, 줄 끝을 빼면 Mac 것과도 같다.
3. `scripts/check.sh && scripts/check.sh templates`. 확인: 통과.
4. CLI 로 새로 만든 앱을 임시 MongoDB 에 붙여 조회와 엑셀을 고치기 전과 뒤로 비교하고, 사용자의 샘플 DB 로 `run-cases.mjs` 를 돌린다. 확인: 민감 필드가 없고 케이스 결과가 전보다 나빠지지 않는다.

### 2026-12-24 17:44 FIX 1. 버그 재현

테스트로 재현했다(직접 만들 수 있는 재현이라 멈추지 않음). Windows 11, Node v26.15.0 에서 `node --test scripts/tests/windows-mongo-sensitive-fields.test.mjs`: 21건 중 18 실패, 3 통과, 건너뜀 0. 결과에 `+ passwordHash: 'leaked-value'`, `+ client_secret`, `+ pwd` 등 열 가지가 맨 위, `user`, `accounts` 배열 안에 나왔다. 통과한 3건은 "민감 필드만 고른 조회" 시험으로, 지금도 되는 동작이 깨지지 않는지 보는 것이다. 가짜 DB 는 projection 과 `$unset` 을 적용하지 않으므로, 고치기 전 실제 DB 에서는 맨 위의 `password`, `passHash` 만은 빠진다.

### 2026-12-24 17:45 FIX 2. 코드 수정

세 템플릿에 #307 과 같은 변경을 했다. `build-columns.ts` 셋은 줄 끝을 빼면 Mac 것과 같다. `server.ts` 는 찾기·집계·내보내기 결과를 `stripSensitiveFields` 에 통과시키고, 채팅은 같은 함수의 결과를 쓴다. 프롬프트의 제외 안내도 같은 문구다. 쓰지 않게 된 `SENSITIVE_FIELDS`, `withSensitiveFieldsUnset` 은 지웠다. 두 이름은 `templates/windows`, `CLAUDE.md`, `README.ko.md`, `docs/test-cases/README.md`, `docs/windows-platform-spec.md` 에 없다.
같은 테스트: 21건 중 21 통과, 건너뜀 0.

### 2026-12-24 17:47 FIX 3. 테스트·검사 통과

Windows 11, Node v26.15.0 에서 돌렸다.
- `scripts/check.sh`: 통과(시작 화면의 이름까지만. 첫 질문과 실행 권한은 Windows 라 확인하지 못했다). `scripts/check.sh templates`: MongoDB 셋 모두 통과(TS7016 0건).
- 실제 확인: CLI 로 새로 만든 앱 셋과, 거기서 `server.ts`, `build-columns.ts` 만 `origin/main` 의 것으로 바꾼 고치기 전 앱 셋을 임시 MongoDB 8.0.13 에 붙였다. 민감 필드 9종을 맨 위, 중첩 문서, 배열, DBRef, Code 안에 넣은 문서 3건으로 찾기 3가지와 집계 3가지(`$lookup` + `$unwind`, `$group` 포함)를 조회하고 가지마다 `/db-export` 도 불렀다. 민감 필드만 없는 같은 문서와 값까지 비교했다(`secretary`, `passport`, 건수 포함).
  - 고치기 전: 앱마다 6가지 중 5 실패(화면과 엑셀 데이터에 민감 값), 1 성공.
  - 고친 뒤: 앱마다 6가지 중 6 성공.
단계가 끝나지 않음. `run-cases.mjs` 와 화면 확인이 남았다.

### 2026-12-24 17:54 FIX 3. 테스트·검사 통과

Windows 11, Node v26.15.0. 앞 항목에서 남은 둘을 돌렸다.
- `run-cases.mjs --db mongodb`(사용자의 `sample_data` 를 읽기만 함. Schema Index 는 고친 claude 앱의 `npm run schema` 로 새로 만들어 셋이 같이 씀): 직접 조회는 세 앱 모두 11건 중 11 통과. 자연어는 claude 8건 중 7, codex 8건 중 7, gemini 8건 중 8 통과. gemini 는 `agy` 가 기본 모델 `gemini-3.8-flash-medium` 을 몰라(이슈 메모) `.env` 의 모델을 `gemini-4-hydrogen-medium` 으로 바꿔 돌렸다.
- 실패한 것은 두 앱 모두 TC-02 다. LLM 이 `year` 가 아니라 `released` 로 걸러 500건이 나온다(기대 480건). 새로 만든 `collection-mapping.md` 의 주요 필드에 `year` 가 없다. 같은 Schema Index 로 같은 질문을 4번씩 보내 고치기 전 앱과 비교했다. 480건이 나온 것은 고치기 전 claude 1번, codex 0번, 고친 뒤 claude 0번, codex 2번이고 나머지는 모두 500건이다. 고치기 전에도 나므로 이 수정과 무관하다고 봤다.
- 화면: 임시 MongoDB 8.0.13 에 고치기 전과 뒤의 앱을 하나씩 붙이고, 창을 숨긴 Chrome 에 `회원 전체 목록을 모든 필드로 보여줘` 를 넣어 진짜 LLM CLI 로 조회한 뒤 엑셀 버튼으로 받은 파일을 읽었다. 세 앱 모두 고치기 전에는 화면과 엑셀에 `passwordHash` 등 7개 열과 중첩된 민감 값이 있었고, 고친 뒤에는 둘 다 없었다. `secretary`, `passport`, 3건은 그대로였다.
- 띄운 앱, Chrome, 임시 MongoDB 는 스크립트가 껐다. 27117 포트가 닫힌 것을 봤다.

### 2026-12-24 17:54 after 1. 테스트·검사와 검토

검사 결과는 FIX 3 과 같다. 내놓는 것은 없다. 지운 이름 `SENSITIVE_FIELDS`, `withSensitiveFieldsUnset` 이 문서에 없는 것은 FIX 2 에 적었다.
단계가 끝나지 않음. 독립 검토가 남았다.

### 2026-12-24 17:58 after 1. 독립 검토와 반영

검토한 커밋: edac0a65b3998aa2ee4e81dbcc2f737ee0a500d6. 새 서브에이전트(Claude Opus 5.6), 156초. 지적 2개(낮음 2): 1개 반영, 1개 범위 밖.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | server.ts `applyProjectionSecurity` | `{_id: 1, passwordHash: 0}` 이면 제외가 지워져 `_id` 만 나온다 | 적합, 반영 | 임시 MongoDB 8.0.13 에서 봤다. 고치기 전 앱은 `password` 만, 이 변경 뒤에는 `passwordHash` 도 그랬다. 포함인지 볼 때 `_id` 를 뺀다 |
| Claude Code | server.ts `buildCollectionGuide`, before 6 의 "Mac 과 다른 점" | `collection-mapping.md` 의 "주요 필드"에 적힌 민감 필드 이름은 프롬프트에 들어간다. 그 파일을 만드는 `seeds/mongodb/extract-schema.ts` 도 두 이름만 뺀다 | 사실, 범위 밖 | 값이 아니라 이름이다. 이슈는 필드 목록이 Windows 에 없어 해당하지 않는다고 했고 `seeds/` 는 두 OS 가 함께 쓴다. #307 과 같은 판정. PR 확인에서 알린다 |

`_id` 테스트 3건(템플릿마다 하나)을 더해 고치기 전에 돌렸다: 24건 중 3 실패(그 3건), 21 통과. 고친 뒤: 24건 중 24 통과, 건너뜀 0. `scripts/check.sh`, `scripts/check.sh templates` 통과(Windows 11).
임시 MongoDB 비교도 다시 돌렸다. 새로 만든 앱에 고친 `server.ts` 를 넣어 FIX 3 의 6가지를 다시 보니 세 앱 모두 6 성공이고, claude 앱에서 `{_id: 1, passwordHash: 0}` 은 민감 필드만 빼고 나머지를 모두 보인다. `run-cases.mjs` 와 화면 확인은 다시 돌리지 않았다.
Mac 의 `server.ts` 도 같은 줄이라 같은 문제가 있다(코드로만 봄). 고치지 않고 PR 확인에서 알린다.

### 2026-12-24 18:09 after 1. 뒤에 바뀐 것의 확인

새 서브에이전트(Claude Opus 5.6)가 `git diff edac0a65b3998aa2ee4e81dbcc2f737ee0a500d6` 과 검토 이력을 읽었다. 92초. 테스트는 돌리지 않았다. 지적 2개(중간~낮음 1, 낮음 1): 모두 적합, 반영.
- `server.ts` `applyProjectionSecurity`: 앞의 반영이 새 오류를 만들었다. `{_id: 1, user: {name: 1}, password: 0}` 처럼 포함을 중첩 객체나 식으로 적으면 제외가 남아 MongoDB 가 거절한다. 원인은 포함인지 추측해 제외를 지울지 정한 것이다. 민감 필드 제외는 늘 지우고(결과는 서버가 걷어 낸다), 1 로 고른 다른 필드가 없으면 `_id: 1` 도 지운다.
- `build-columns.ts`: `{_id: 1, passwordHash: 0}` 의 결과가 0건이면 열이 `_id` 만 나온다. 위에서 `_id: 1` 이 지워져 함께 풀린다. `build-columns.ts` 는 고치지 않았다.
테스트를 27건으로 늘렸다. 단언은 구현 전에 실패를 보며 두 번에 나눠 더했다(24건에서 27건으로 늘린 때 27건 중 6 실패, `$slice` 를 더한 때 3 실패). 중첩 객체 시험은 그 뒤 모양을 바꿔서, 제외를 지우는 줄을 잠시 빼 실패를 봤다: 27건 중 9 실패(포함에 섞인 제외, 중첩 객체, `_id` 시험이 템플릿마다 하나씩). 복사해 둔 파일로 되돌리고 `cmp` 로 같은 것을 봤다.
최종 코드(Windows 11): 27건 중 27 통과, 건너뜀 0. `scripts/check.sh`, `scripts/check.sh templates` 통과.
- 임시 MongoDB 8.0.13: FIX 3 의 6가지가 세 앱 모두 6 성공. claude 앱에 projection 12가지(중첩 객체, 식, `$slice`, `_id` 조합 포함)를 보내 오류와 민감 값이 없고, 요청한 필드가 나왔다.
- 화면: claude 앱만 다시 봤다. 화면과 엑셀에 민감 값이 없다. codex, gemini 의 화면은 처음 코드(edac0a6)에서 본 것이다.
단계가 끝나지 않음. `run-cases.mjs` 의 TC-07 비교와 마지막 확인이 남았다.

### 2026-12-24 18:28 after 1. 뒤에 바뀐 것의 확인

`run-cases.mjs` 를 다시 돌리다 제외 안내 문구가 답을 나쁘게 만드는 것을 찾아 고쳤다.
- 찾은 것: codex 의 TC-07("댓글을 가장 많이 단 사용자 5명 보여줘")이 5건이 아니라 234건을 냈다. LLM 이 5건 제한을 넣지 않고 프롬프트의 "마지막 stage 는 반드시 `$limit: 500`" 규칙만 따랐다.
- 같은 질문을 고치기 전과 뒤의 codex 앱에 60번씩 보냈다(6, 24, 30번으로 나눠). 5건이 아닌 답: 고치기 전 6번, 고친 뒤 20번. LLM 이 받는 것 가운데 다른 것은 #307 에서 옮긴 제외 안내 한 줄뿐이다.
- 고친 것: 판정 기준은 두고 괄호 안의 예시와 "중첩 문서 안도 포함", "secretary 는 해당 없음"을 뺐다. 새 문구로 60번(30번씩 두 번): 5번. "중첩 문서 안도 포함"만 남긴 문구는 30번 중 5번이라 쓰지 않았다. 값은 서버가 걷어 내므로 문구가 짧아도 새지 않는다.
- 예시를 빼도 `secretary` 를 피하지 않는지 봤다: 임시 MongoDB 에 이름, `passport`, `secretary` 를 물어 세 앱 3번씩 모두 세 필드가 나왔다.

최종 코드의 결과(Windows 11, Node v26.15.0). 앞 항목의 "최종 코드"는 문구를 고치기 전 것이라 이것으로 바꾼다.
- `node --test scripts/tests/windows-mongo-sensitive-fields.test.mjs`: 27건 중 27 통과, 건너뜀 0. `scripts/check.sh`(첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates`: 통과.
- 임시 MongoDB 8.0.13: FIX 3 의 6가지가 세 앱 모두 6 성공(고치기 전은 앱마다 1 성공). claude 앱의 projection 12가지에 오류와 민감 값이 없다.
- 화면: 세 앱 모두 창을 숨긴 Chrome 에서 질문을 넣어 봤다. 화면과 받은 엑셀 파일에 민감 값이 없고 `secretary`, `passport`, 3건은 그대로다.
- `run-cases.mjs`: 직접 조회는 세 앱 모두 11건 중 11 통과. 자연어 8건은 claude 6 통과, 1 확인 필요(TC-03), 1 실패(TC-02). codex 7 통과, 1 실패(TC-02). gemini 8 통과(모델을 바꿔 돌림).
  - TC-02 는 FIX 3 에 적은 대로 고치기 전에도 난다.
  - TC-03 은 LLM 이 필드를 고르지 않아 Schema Index 에 없는 `preferences` 가 나온 것이다. claude 앱에 8번씩 보내 고치기 전 1번, 고친 뒤 2번이다.
- Mac 템플릿에도 같은 긴 문구가 있다. Mac 에서 답이 나빠지는지는 재지 않았다. 고치지 않고 PR 확인에서 알린다.
단계가 끝나지 않음. 마지막 확인이 남았다.

### 2026-12-24 18:31 after 1. 뒤에 바뀐 것의 확인

마지막 확인을 기다리는 동안 시연했다.
- 사용자: 시연 가능한가요?
- 사용자: 아니 왜 자꾸 묻는거야 원래 크롬 브라우저에서 잘 했잖아
- 브라우저 확장을 쓰는 스킬을 불러 설치를 묻는 창이 떴다. 사용자가 평소 쓰는 Chrome 의 새 창으로 바꿨고, 확장을 쓰지 않는다는 것을 메모리에 적었다.
- 임시 MongoDB 에 붙인 claude 앱의 고치기 전과 뒤를 위아래로 놓고 `회원 전체 목록을 모든 필드로 보여줘` 를 자동으로 넣었다. 첫 창은 표가 화면 밖이라 고쳐 다시 열었다. 고치기 전은 `passwordHash` 등 7개 열이 나오고 고친 뒤는 나오지 않는다. 창이 맨 앞에 있는 것을 화면 갈무리로 봤다.
단계가 끝나지 않음.

### 2026-12-24 18:31 after 1. 뒤에 바뀐 것의 확인

마지막 확인. 새 서브에이전트(Claude Opus 5.6)가 `git diff 246e2f0e45662ddc418681827b8fa5651e073700` 을 확인했다. 걸린 시간은 받지 못했다. 테스트 27건 중 27 통과와 두 검사의 통과도 다시 봤다. 지적 1개(낮음), 참고 2개.
- `server.ts` `applyProjectionSecurity`: `_id: 1` 만이 아니라 계산식으로 적은 `_id`(`{_id: "$customerId", label: "$name", password: 0}`)도 지워져, 오류 없이 원래 `_id` 가 나온다. 적합. 새는 값은 없고 드물다. 두 번째 확인이 찾은 것이라 고치지 않고 PR 확인에서 알린다. 고치려면 조건을 `_id` 가 1 이나 true 일 때로 좁힌다.
- 참고 1: 앞 항목의 "문구가 짧아도 새지 않는다"는 다른 이름으로 바꿔 내보낸 값은 빼고 맞는 말이다(이슈의 범위 밖). 여기서 바로잡는다.
- 참고 2: `{name: 1, user: {password: 0}}` 처럼 제외를 중첩 객체 안에 적은 것은 지우지 않는다. `origin/main` 도 같다. 고치지 않는다.

### 2026-12-24 18:32 after 2. 커밋 · 푸시 · PR

PR https://github.com/timonPark/database-chat/pull/342 를 만들었다(라벨 FIX, risk:medium). 바뀐 파일이 워크플로의 `paths` 에 들지 않는다.
라벨을 정하느라 Mac PR #332 의 라벨을 조회했다. Mac PR 은 조회하지 말라는 규칙을 어긴 것이다. 기록에 이미 적혀 있어 볼 필요도 없었다.

### 2026-12-24 18:34 after 3. PR 확인

PR 주소와 결과를 알리고 멈췄다. 사용자: PR URL주세요
주소를 다시 주고 시연 창과 서버를 껐다. 머지 승인은 아직 없다.
단계가 끝나지 않음.

### 2026-12-24 18:34 after 3. PR 확인

바로잡음: 앞 항목의 "시연 창을 껐다"는 틀렸다. 끄려고 보니 사용자가 그 창에서 PR 을 보고 있어 두었다. 끈 것은 앱 둘과 임시 MongoDB 다(포트 27117, 30800~30899 가 닫히고 mongod 가 없는 것을 봤다).
단계가 끝나지 않음.

### 2026-12-24 18:34 after 3. PR 확인

사용자: 네 머지하세요 (PR #342 의 머지 승인)
함께 추천한 이슈 둘(Mac 의 projection 과 긴 제외 문구, "주요 필드"의 민감 필드 이름)을 만들지는 답이 없었다.

### 2026-12-24 18:37 after 4. 머지

PR #342 를 `--squash` 로 머지했다. 머지 커밋 e60444e113377fea88346dfe00ec9ae643dfbd3d. 머지 직전 `mergeable` 은 MERGEABLE 이었다.
이 항목은 머지하고 바로 적지 않고 회고를 준비한 뒤에 적었다.
시험용 파일과 `.env`, 임시 MongoDB 를 지웠다. 포트 27117, 30800~30899 를 쓰는 것과 이 세션의 임시 폴더를 쓰는 프로세스가 없는 것을 봤다.

### 2026-12-24 18:37 after 5. 회고

머지한 `main`(c0a23a9810a9a267cc72b183fde7727024e57c32)에서 `node --test scripts/tests/windows-mongo-sensitive-fields.test.mjs` 를 다시 돌렸다: 27건 중 27 통과, 건너뜀 0(Windows 11, Node v26.15.0).

겪은 일:
- 중단: 임시 MongoDB 를 내려받아도 되는지: 올리지 않음, 사용자만 정할 수 있는 것이었다
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: 시연 가능한가요?: 올리지 않음, 질문이고 바로 시연했다
- 사용자: 아니 왜 자꾸 묻는거야 원래 크롬 브라우저에서 잘 했잖아: 제안 1, 실수 문제집 항목 54
- 사용자: PR URL주세요: 올리지 않음, 주소는 앞 메시지에 있었고 다시 드렸다
- #307 에서 옮긴 제외 안내 문구가 codex 의 답을 나쁘게 함: 이 이슈에서 고침. 제안 2, 실수 문제집 항목 55
- 검토 지적을 반영하다 새 오류를 만듦: 이 이슈에서 고침, 실수 문제집 항목 56
- Mac PR #332 의 라벨을 조회함: 올리지 않음, 내 실수. 실수 문제집 항목 57
- 창을 껐는지 보기 전에 껐다고 적음: 이 이슈에서 바로잡음, 실수 문제집 항목 58
- before 6~9 를 한꺼번에 적고 after 4 를 늦게 적음: 올리지 않음, 내 실수. 실수 문제집 항목 59
- `unzip` 이 없어 다시 돌림: 올리지 않음, 내 실수. 실수 문제집 항목 60
- 회고 제안의 근거를 넓게 적음: 이 이슈에서 바로잡음, 실수 문제집 항목 61
- 범위 밖 지적(`collection-mapping.md` 의 민감 필드 이름), Mac 의 같은 문제, 마지막 확인의 `_id` 계산식: PR 확인에서 알림
- 자연어 TC-02, TC-03 실패와 `agy` 가 모르는 gemini 기본 모델: PR 확인에서 알림

제안:
1. 워크플로우: 시연할 브라우저와 입력 방법을 정해 둔다
   - 겪은 일: 확장을 쓰는 스킬을 불러 설치를 묻는 창이 떴고 사용자가 바로잡았다 (after 1). #299 에서도 임시 프로필 Chrome 과 가려진 창을 바로잡았다
   - 고칠 곳: `CLAUDE.md` "소통"의 시연 줄에 더한다. "시연하는 브라우저는 사용자가 평소 쓰는 Chrome 의 새 창이다. 임시 프로필, 자동화 옵션, 브라우저 확장은 쓰지 않고, 입력은 시연용 앱 사본에 자동 입력을 넣어 한다. 창을 고정하지 않고, 맨 앞에 보이고 결과가 화면 안에 있는지 본 뒤 알린다. (시연이 아닌 확인은 창을 숨긴 브라우저로 해도 된다.)"
   - 이미 막는가: 아니다. #299 는 #339 에 넣을지 여쭙겠다고 적었지만 #339 의 규칙에는 없다. 이 PC 의 메모리에만 있고, 그 메모리에는 확장이 적혀 있지 않았다
   - 환경 탓인가: 그렇다. 저장소 문서에 시연할 브라우저가 없다
   - 되풀이되는가: 사용자가 두 이슈에서 말로 바로잡았다
   - 적절: 반박을 버팀. 이미 있는 줄에 붙고 시연할 때만 든다. 반박이 찾은 허점(입력 방법이 없음, 창을 숨긴 확인까지 막음, 창을 고정할 수 있음)을 문구에 반영했다
2. 시험: 시스템 프롬프트를 바꾸면 자연어 케이스를 되풀이해 비교한다
   - 겪은 일: 긴 제외 안내 문구에서 codex 의 TC-07 이 틀린 답이 60번 중 6번에서 20번으로 늘었다. `run-cases.mjs` 를 한 번씩 돌린 처음에는 통과했고, 다시 돌리다 우연히 찾았다 (after 1). 같은 문구를 넣은 #307 은 한 번씩 돌려 통과로 보았다(Mac 에서 나빠지는지는 재지 않았다)
   - 고칠 곳: `docs/test-cases/README.md` 의 "실행 방법". "시스템 프롬프트를 바꿨으면 고친 앱마다 자연어 케이스를 5번씩 돌리고(`--skip-direct`), 한 번이라도 틀린 케이스는 고치기 전 앱과 60번씩 보내 비교한다. 고치기 전에도 늘 틀리는 것이 드러나면 거기서 멈춘다." `CLAUDE.md` 의 `run-cases.mjs` 줄에는 "시스템 프롬프트를 바꿨으면 그 문서의 되풀이 비교도 한다"만 더한다
   - 이미 막는가: 아니다. 지금 줄은 돌리라고만 하고 횟수가 없다
   - 환경 탓인가: 그렇다. 규칙대로 돌려도 놓친다
   - 되풀이되는가: #307 과 이 이슈에서 두 번 놓쳤다
   - 적절: 반박을 버팀. 처음 문구는 반박됐다(걸린 케이스가 있어야 시작해 #307 을 막지 못하고, 30번으로는 차이를 절반쯤만 가려낸다). 고친 문구는 이번 같은 차이를 약 87% 로 찾는다(반박한 서브에이전트의 계산). 프롬프트를 바꾼 이슈에만 앱마다 40~70번의 LLM 호출이 더 든다

올리지 않는 것:
- Mac PR 조회, 기록을 몰아 적음, 결과를 보기 전에 적음, `unzip`: 이미 규칙이나 메모가 있는데 따르지 않은 내 실수

### 2026-12-24 18:37 after 6. 최종 기록

결과: Windows 의 MongoDB 앱 셋(claude, codex, gemini)이 비밀번호로 보이는 필드를 화면, 엑셀, 결과 열 목록에 내보내지 않는다. 중첩 문서와 배열 안도 같고 `secretary`, `passport` 는 그대로 나온다. 확인은 모두 Windows 11 에서 했다.
확인하지 못함: gemini 의 자연어를 기본 모델로 돌리는 것, Mac 에서 긴 제외 안내 문구가 답을 나쁘게 하는지.
남은 것(이슈로 만들지 사용자에게 여쭐 것): 회고 제안 1, 2. Mac 템플릿의 `{_id: 1, passwordHash: 0}` 과 긴 제외 안내 문구. `collection-mapping.md` 의 "주요 필드"에 적힌 민감 필드 이름이 LLM 에 가는 것(두 OS 공용).
