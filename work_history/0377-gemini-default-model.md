# #377 Windows Gemini 앱의 기본 모델이 agy 목록에 없어 스키마 생성이 실패하는 문제 고치기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/377 |
| 브랜치 | issue/377-gemini-default-model |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-28 09:22 |
| 완료 시간 | 2026-12-28 10:22 |
| PR | https://github.com/timonPark/database-chat/pull/387 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-28 09:49 | 사용자가 잠깐 멈추라고 함. 모델 견주기를 끊음 | 2026-12-28 09:50 |
| 2026-12-28 10:04 | PR 확인 대기 | 2026-12-28 10:14 |
| 2026-12-28 10:19 | 병합 뒤 PR 재확인 대기 | 2026-12-28 10:21 |

## 이력

### 2026-12-28 09:38 before 1. 이슈 식별자 받기

#377. 사용자가 이 세션에 맡겼다. #378, #379 는 다른 세션이 한다.

### 2026-12-28 09:38 before 2. 이슈 읽기

라벨 FIX, `platform:windows`, `provider:gemini`. 막는 이슈 #245 는 닫혔다. 댓글 없음.

### 2026-12-28 09:38 before 3. 브랜치 생성

`origin/main`(9c6c11f)에서 `issue/377-gemini-default-model` 과 worktree 를 만들었다.

### 2026-12-28 09:38 before 4. worktree 로 들어가기

`npm ci` 와 옛 기록 복사가 끝났고 `git status --short` 에 나온 것이 없다.

### 2026-12-28 09:38 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. GitHub 프로젝트는 쓰지 않는다. 1~5단계의 이력은 일을 시작한 뒤에 한꺼번에 적었다.

### 2026-12-28 09:38 before 6. 브레인스토밍

되짚기: 기본값 `gemini-3.8-flash-medium` 이 `agy` 1.6.4 에 없어 새로 만든 Windows Gemini 앱의 스키마 생성과 채팅이 실패한다. 기본값을 있는 모델로 바꾸고, 없는 모델이면 고치는 방법을 알린다.

이슈에 없던 것:
- 스키마 생성(`generate-schema.ts`)은 `.env` 의 `GEMINI_MODEL` 을 읽지 않고 스크립트의 기본값만 쓴다. `.env` 를 고치라는 안내가 맞으려면 읽어야 한다. `.env` 의 값을 기본 선택으로 쓰게 한다.
- `agy` 는 `agy models` 목록에 없는 `Gemini Neon (Low)`(이름)와 `gemini-4-neon`(접미어 없음)도 받는다. 실제로 불러 봤다. 목록과 견줘 미리 막으면 되는 모델도 막히므로, `agy` 가 낸 오류를 보고 안내한다.

만들 것: Windows Gemini 앱 5개의 새 기본 모델(내놓는 것: 새 기본 모델 이름), 없는 모델의 안내(채팅, 스키마 · 인덱스 · ERD 생성), `1. llm_provider/gemini/` 의 목록과 기본값. README 의 기본값도 OS 를 나눠 적는다.
만들지 않을 것: Mac 템플릿과 `seeds/mongodb/*.gemini.ts`, `src/index.ts` 의 Mac 용 기본값(두 곳 모두 Windows 앱에는 쓰이지 않는다), 다른 provider.
완료 기준과 확인 수단: 이슈의 다섯 가지. 1번은 진짜 `agy` 와 DB(MongoDB, Oracle)로, 2 · 3번은 새 테스트와 진짜 `agy` 로, 4번은 `run-cases.mjs`, 5번은 `agy models` 와 견준다. DB 접속 값은 `seeds/mongodb/seed.sh`, `seeds/oracle/seed.sh` 의 시험용 값이다.
카테고리: FIX. 사용자에게 여쭐 것 없음.

### 2026-12-28 09:38 before 7. 이슈 카테고리 확정

FIX. 붙어 있는 라벨과 같다.

### 2026-12-28 09:38 before 8. 과거 기록 확인

0245(기본 모델이 없어 `gemini-4-hydrogen-low` 로 바꿔 시험함), 0359(`run-agy.ts` 와 오류 안내를 만듦).

### 2026-12-28 09:38 before 9. 플랜 작성

1. 테스트 `scripts/tests/windows-gemini-model.test.mjs`: 고치기 전 코드에서 실패를 본다
2. 템플릿 5개와 `run-agy.ts` 를 고친다: 새 테스트와 `windows-env-block` 이 통과
3. `gemini-4-hydrogen-low` 와 가벼운 후보를 MongoDB · Oracle 의 자연어 질문으로 5번씩 견준다
4. 문서: 목록을 `agy models` 와 견준다

### 2026-12-28 09:38 FIX 1. 버그 재현 대기

멈추지 않았다. 진짜 `agy` 1.6.4 로 직접 재현했다: `agy -p "say ok" --model gemini-3.8-flash-medium` → `error: invalid model selection (--model "gemini-3.8-flash-medium" --effort ""): model gemini-3.8-flash-medium is not recognized as a known model or custom model in settings`, 종료 코드 1.
새 테스트를 `origin/main`(9c6c11f)의 코드에서 돌려 13개 모두 실패하는 것을 봤다.

### 2026-12-28 09:48 FIX 2. 코드 수정

템플릿 5개, `run-agy.ts`, 새 테스트를 썼고 모델을 견주는 중이다.
사용자: 아니 모델을 왜 상위 모델 사용해요?
단계가 끝나지 않음.

### 2026-12-28 09:58 FIX 2. 코드 수정

- 기본값을 Windows Gemini 템플릿 5개(`.env.example`, `server.ts`, `generate-schema.ts`, MongoDB 의 `generate-index.ts` · `generate-erd.ts`)와 `src/windows-readme.ts` 에서 `gemini-4-hydrogen-low` 로 바꿨다. 스키마 생성은 `.env` 의 `GEMINI_MODEL` 을 기본 선택으로 쓴다.
- `run-agy.ts` 의 `outdatedMessage` 를 `knownErrorMessage` 로 바꾸고 없는 모델의 안내를 넣었다.
- 진짜 `agy` 로 확인하다 찾아 고친 것: 스키마 생성이 LLM 을 부르기 전에 있던 문서를 지워, 모델이 없으면 안내만 나오고 문서가 모두 사라졌다. 답을 받은 뒤에 지운다. 테스트는 고치기 전에 5개 실패를 봤다. claude, codex 의 같은 코드는 보지 않았다.
- 테스트 도구 `runScript`, `chat` 을 `windows-app.mjs` 로 옮겼다.

모델 견주기(2026-12-28, 자연어 케이스, `--retry 0`, 같은 스키마 문서, 두 모델을 동시에):

| 모델 | Oracle 13개 | MongoDB 8개 | 한 회차 평균 |
|---|---|---|---|
| `gemini-4-hydrogen-low` | 5번 모두 통과 | 4번 모두 통과 | 103.4초, 60.9초 |
| `gemini-helium-low` | 5번 모두 통과 | 5번 모두 통과 | 105.0초, 58.8초 |

Google 가격표의 값은 둘이 같다($1.50 / $7.50). Hydrogen 의 MongoDB 5번째는 사용자가 멈추라고 해 끊었다. 가격과 결과를 보이고 `gemini-4-hydrogen-low` 로 정할지 여쭈었다.
사용자: 잠깐 멈춰보세요 / 제일 가벼운 모델로 하는거에?요 / 네 계속 진행하세 요

### 2026-12-28 09:58 FIX 3. 테스트·검사 통과

- `windows-gemini-model` 13, `windows-env-block` 89, `windows-history` 30, `windows-readme` 17, `compose-template` 10, `find-cli` 62, `gemini-install` 21 통과. 건너뛴 것 없음. 문서를 늦게 지우게 고친 뒤에는 앞의 둘만 다시 돌렸다.
- `scripts/check.sh`, `scripts/check.sh templates` 통과.
- 진짜 `agy` 1.6.4 와 DB 로, 새로 만든 앱에서 `GEMINI_MODEL` 을 고치지 않고: 스키마 생성 Oracle 7개 · MongoDB 23개, 직접 쿼리 Oracle 13 · MongoDB 11 통과, 질문 1개(TC-01) 통과.
- `.env` 를 `gemini-3.8-flash-medium` 으로 바꾸면 두 앱의 채팅과 스키마 생성이 모두 안내를 보인다.
- `models.md` 의 Gemini 목록을 `agy models` 와 `diff` 로 견줘 같았다.
- MySQL, PostgreSQL, MSSQL 앱은 흉내 CLI 와 DB 로만 봤다.

### 2026-12-28 10:02 after 1. 테스트·검사와 검토

검토한 커밋 `17adbc2`. 도구: Claude Code 서브에이전트(Claude Opus 5.6). 지적 6건, 반영 3건.

| # | 지적 | 판정 |
|---|---|---|
| 1 | LLM 을 부르기 전에 문서를 지우는 코드가 Windows claude 5개, codex 5개에 남아 있다 | 사실, 범위 밖. `grep` 으로 10개를 확인했다. PR 확인에서 알린다. 앞에 "보지 않았다"고 적은 것을 이것으로 바로잡는다 |
| 2 | `gemini-mongodb` 의 `generate-index.ts` 가 LLM 을 부르기 전에 `index.md`, `collection-mapping.md` 를 뼈대로 덮어쓴다 | 사실, 범위 밖. 전부터 그렇고, 모델이 없을 때 `npm run schema` 는 그 앞에서 멈춘다. PR 확인에서 알린다 |
| 3 | 전체 업데이트가 중간에 실패하면 옛 문서가 남아 "없는 것만 만들기"로 이어 할 수 없다 | 적합. PR 의 위험에 적는다 |
| 4 | Hydrogen 을 고른 이유가 없다 | 적합. `models.md` 와 PR 에 적었다: 정확도와 가격이 같고 속도가 DB 에 따라 엇갈려(두 DB 의 합 164.3초와 163.8초) 비교의 기준을 두었다 |
| 5 | 스키마 생성에서 모델을 직접 잘못 입력해도 `.env` 를 고치라고 한다 | 부적합. 이슈가 정한 문구이고 모델 이름과 `agy models` 가 함께 나온다 |
| 6 | 스키마 생성은 셸에서 준 `GEMINI_MODEL` 을 쓰지 않는다 | 적합. `env.md` 에 적었다 |

뒤에 바뀐 것은 문서 두 줄과 기록뿐이라 직접 다시 읽었다. 테스트와 검사는 다시 돌리지 않았다.
내놓는 것: 새 기본 모델 이름 `gemini-4-hydrogen-low`.

### 2026-12-28 10:02 after 2. 커밋 · 푸시 · PR

https://github.com/timonPark/database-chat/pull/387 (`risk:low`: 파급 범위 하나)

### 2026-12-28 10:04 after 3. PR 확인

CI 통과(`gh pr checks 387`). 평소 Chrome 의 새 창 두 개로 새로 만든 Oracle 앱을 시연했다: 옛 모델이 적힌 앱은 안내가, 기본값 앱은 "부서별 직원 수 알려줘"의 결과가 나왔다. 안내 창은 다른 세션의 창에 가려져 한 번 앞으로 올렸다.

### 2026-12-28 10:13 after 3. PR 확인

사용자: 혹시 시연 화면을 띄운게 본인인가?요 / 시연 다시해주세요 저 못봤어요
시연 창 하나가 다른 창 뒤에 있었고, 누가 띄웠는지 묻는 말에 창과 서버를 닫아 사용자가 보지 못했다. 두 창을 나란히 놓아 다시 띄우고, 둘 다 가려지지 않은 것을 화면 갈무리로 확인했다.
단계가 끝나지 않음.

### 2026-12-28 10:14 after 4. 추가 작업 또는 머지

사용자가 머지를 승인했다("네 머지 할께요"). 시연 창과 서버를 닫았다.

### 2026-12-28 10:18 after 4. 추가 작업 또는 머지

머지 전에 #379(PR #386)가 먼저 들어와 `templates/windows/gemini-mongodb/scripts/generate-schema.ts` 의 머리 부분이 충돌했다. 병합 커밋 `1a7424c`.
- 해결: #377 의 `.env` 모델 읽기와 새 기본값, #379 의 `detail-files.js` 에서 가져온 `ENTITY_DIR` 를 모두 남겼다.
- 함께 도는 동작: #379 는 전체 업데이트 끝에 상세 파일이 모두 있을 때만 지운 컬렉션을 정리한다. #377 은 답을 받은 배치의 옛 문서를 지우고 쓰므로, LLM 이 빠뜨린 컬렉션은 전처럼 문서가 없어 정리하지 않는다.
- 병합한 코드에서 `windows-dropped-collections` 21, `windows-gemini-model` 13, `windows-env-block` 89, `windows-history` 30 통과, 건너뛴 것 없음. `scripts/check.sh`, `scripts/check.sh templates`(7개) 통과. 진짜 `agy` 와 DB 로는 병합한 뒤 다시 보지 않았다.
- 시연 창 하나에는 사용자가 연 PR 탭이 있어 닫지 않았다. 서버는 껐다.

### 2026-12-28 10:19 after 1. 테스트·검사와 검토

병합 해결과 앞의 검토 뒤에 바뀐 문서를 새 서브에이전트(Claude Opus 5.6)가 확인했다. 코드 지적 없음. 사실과 다른 문장 2건은 적합으로 고쳤다.
- PR 본문의 "테스트를 다시 돌리지 않았습니다": 병합과 다시 돌린 결과로 바꿨다.
- 앞 항목의 "시연 창과 서버를 닫았다"는 틀렸다. 서버와 창 하나를 닫았고, 사용자가 PR 을 연 창은 두었다.

### 2026-12-28 10:19 after 3. PR 확인

병합으로 코드가 바뀌어 다시 확인을 부탁했다. 화면은 앞의 시연 뒤로 바뀌지 않아 다시 띄우지 않았다. 범위 밖 2건은 첫 확인에서 추천과 함께 알렸다.

### 2026-12-28 10:21 after 4. 추가 작업 또는 머지

사용자가 병합 뒤의 코드로 머지를 승인했다("네 머지해주세요").

### 2026-12-28 10:22 after 5. 회고

겪은 일:
- 중단: 모델 견주기를 멈추라고 함: 실수 문제집 항목 134
- 중단: PR 확인 대기 두 번(병합 뒤 한 번 더): 올리지 않음, 정해진 멈춤
- 사용자: "지금 어떤 단계에?요": 올리지 않음, 앞에서 단계와 걸릴 시간을 알렸고 물었을 때 바로 답했다
- 사용자: "아니 모델을 왜 상위 모델 사용해요?", "제일 가벼운 모델로 하는거에?요": 실수 문제집 항목 134
- 사용자: "혹시 시연 화면을 띄운게 본인인가?요", "시연 다시해주세요 저 못봤어요": 올리지 않음, 그때의 규칙(다음 말이 오면 닫는다)대로 닫아 생겼고 #389 가 그 규칙을 이미 고쳤다
- 반영하지 않은 지적 1, 2번: PR 확인에서 알림
- 반영하지 않은 지적 5번: 올리지 않음, 부적합
- 비교 도구를 다시 돌림: 실수 문제집 항목 138
- #379 와의 충돌: 올리지 않음, 같은 파일을 동시에 고쳐 생긴 것으로 문서의 "머지 충돌"대로 풀었다
- 기록을 몰아 적음: 실수 문제집 항목 135
- 결과를 보기 전에 기록함: 실수 문제집 항목 136
- 뒤에 바뀐 문서의 확인을 건너뜀: 실수 문제집 항목 137

제안: 없음

올리지 않는 것:
- 135, 136, 137: 내 실수. 문서대로 했으면 생기지 않았다. 문제집에서 찾은 되풀이: 128번(135), 58번(136). 137은 "검토 뒤", "직접 읽"으로 찾았고 없다
- 134: 내 실수. "가격", "추천 이유"로 찾았고 없다. 추천과 이유를 먼저 적으라는 규칙이 이미 있다
- 138: 삭제 명령은 도구가 막았고 한 번뿐이다. 되풀이는 130번

### 2026-12-28 10:22 after 6. 최종 기록

결과: 새로 만든 Windows Gemini 앱 5개의 기본 모델이 `gemini-4-hydrogen-low` 다. `.env` 의 모델이 `agy` 에 없으면 채팅과 스키마 · 인덱스 · ERD 생성이 고치는 방법을 알리고, 스키마 생성은 `.env` 의 모델을 기본 선택으로 쓰며 실패해도 있던 문서를 지우지 않는다. PR #387 을 머지했다(8d6b93dae0d7328070213d129a23c57a298c00b4).
확인하지 못한 것: MySQL, PostgreSQL, MSSQL 앱의 진짜 DB, 병합한 뒤의 진짜 `agy` 와 DB, 다른 계정의 모델 목록.
