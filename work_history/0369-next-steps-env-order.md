# #369 완료 안내의 Next steps 에서 npm run schema 보다 .env 접속 정보를 먼저 적기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/369 |
| 브랜치 | issue/369-next-steps-env-order |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-27 21:09 |
| 완료 시간 | 2026-12-27 21:27 |
| PR | https://github.com/timonPark/database-chat/pull/370 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-27 21:19 | after 3. PR 확인 대기 (https://github.com/timonPark/database-chat/pull/370) | 2026-12-27 21:24 |

## 이력

### 2026-12-27 21:09 before 1. 이슈 식별자 받기

#369. 이슈 메모 `.claude/issue-briefs/issue-369.md` 로 받았다. 사용자가 이 Windows PC 에서 하라고 한 OS 공통 CLI 문구 이슈다.

### 2026-12-27 21:09 before 2. 이슈 읽기

제목, 본문, 라벨(FIX), 댓글(0개)을 읽었다. 마일스톤 없음, 막는 이슈 0개. 앞서 한 작업은 없다: `git branch -a` 와 `git ls-tree origin/main work_history/` 에 369 가 없었다.

### 2026-12-27 21:09 before 3. 브랜치 생성

원래 폴더 `C:/Project/database-chat`(main). origin/main 6ef5469afbf62785e1425e321dc524270635f097 에서 `issue/369-next-steps-env-order` 와 worktree `../database-chat-369-next-steps-env-order` 를 만들었다.

### 2026-12-27 21:09 before 4. worktree 로 들어가기

`npm ci` 와 옛 기록 복사가 성공했다(종료 코드 0). `git status --short` 출력 없음.

### 2026-12-27 21:09 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. 설정의 GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다. 단계 1~4 는 기록 파일이 생긴 지금 적었다.

### 2026-12-27 21:09 before 6. 브레인스토밍

읽은 것: `src/index.ts` 의 완료 안내와 `runAutoSetup`, `src/security-notice.ts` 와 그 테스트, `scripts/tests/scaffold-answers.mjs`, `seeds/*/seed.sh` 다섯, `docker/*/docker-compose.yml` 다섯, 템플릿 서른의 `.env.example`, README.ko.md 의 실행·Docker 절, `src/windows-readme.ts`, GLOSSARY.md. 결정 기록 네 개는 제목만 보았고 이 이슈와 닿지 않는다.

되짚기: 안내에 적힌 순서대로 하면 `npm run schema` 때 `.env` 에 맞는 접속 정보가 있어야 한다. 이슈의 표는 코드와 맞다(`setupSteps`).

이슈에 더해 본 것
- `seed.sh` 가 채우는 것은 이슈의 설명과 맞다. MySQL 은 DB 이름·계정·비밀번호, Oracle 은 계정·비밀번호·서비스 이름, 나머지 셋은 `DB_DATABASE` 만.
- MongoDB·PostgreSQL·MSSQL 의 `.env.example` 은 여섯 템플릿 모두 `DB_USER_NAME` 이 compose 의 계정과 같다(root·dbuser·SA). 그래서 seed 뒤에 남는 것은 `DB_USER_PASSWORD` 하나다.
- Docker 만 고르면 compose 만 보고는 모르는 값이 있다: MySQL 계정 `root`, MSSQL 계정 `SA`, Oracle 의 `DB_SERVICE_NAME=FREEPDB1`. MySQL 과 MSSQL 은 만들어 둔 DB 도 없어 이름을 사용자가 정한다. MySQL 의 `.env.example` 은 여섯 가운데 넷이 `root`, 둘이 `dbuser` 다. 그래서 `docker-compose.yml` 을 보라고만 적으면 모자라고, DB 마다 어느 값을 넣는지 적는다.

만들 것: 세 경우의 순서를 고친 Next steps. 만들지 않을 것: 자동 실행, `seed.sh`, 보안 안내, 만들어진 프로젝트의 README. 15개 조합이 모두 지원되어 닿지 않는 "아직 미지원 조합" 갈래의 안내도 고치지 않는다.

완료 기준과 확인 수단: 이슈의 네 가지 그대로. 순서는 `scripts/tests/next-steps.test.mjs` 로 보고, 실제 화면은 이 PC 에서 CLI 를 세 경우로 돌려 본다. Mac 의 실제 화면은 볼 수 없다. 여쭐 것 없음.

방법: 안내를 만드는 부분을 `src/next-steps.ts` 의 순수 함수로 떼어 테스트한다(`src/security-notice.ts` 와 같은 모양). 버린 것: `scaffold-answers.mjs` 를 완료 안내까지 가게 바꾸기. 패키지 설치를 기다려야 하고 다른 테스트가 쓴다. 결정 기록과 용어집에 더할 것 없음.

판단한 이슈 카테고리: FIX. 잘못된 순서를 바로잡는다.

### 2026-12-27 21:09 before 7. 이슈 카테고리 확정

FIX. 이슈의 라벨과 같다.

### 2026-12-27 21:10 before 8. 과거 기록 확인

`work_history/*.md` 에서 "Next steps", "setupSteps", "완료 안내"를 찾았다. 겹치는 기록: `0221-env-security-docs.md`. 같은 화면의 보안 안내를 `src/security-notice.ts` 로 떼어 테스트했고, 이 문제를 PR 확인에서 알렸다. 그 방법을 따른다.
바로잡음: before 4 에 "옛 기록 복사가 성공했다"고 적었지만 이 PC 의 원래 폴더에는 세 자리 번호 기록이 없어 복사된 파일은 0개다.

### 2026-12-27 21:10 before 9. 플랜 작성

1. FIX 1: 지금 문구와 순서를 그대로 `src/next-steps.ts` 로 옮기고 순서 테스트를 쓴다 → 고치기 전 실패를 본다. 고치기 전 CLI 의 실제 화면도 세 경우 본다
2. FIX 2: 순서와 문구를 고친다 → 같은 테스트가 통과한다
3. FIX 3: `scripts/check.sh`, `scripts/check.sh templates`, 관련 테스트 → 모두 통과. CLI 를 세 경우로 돌려 화면을 본다. 만든 앱은 저장소 밖에 두고 지운다
템플릿의 동작을 바꾸지 않으므로 `run-cases.mjs` 는 돌리지 않는다.

### 2026-12-27 21:10 FIX 1. 버그 재현 대기

이슈의 완료 기준이 고치기 전에 실패하는 테스트이고 스캐폴더를 돌려 직접 재현할 수 있어 멈추지 않았다. Windows 11, Node v26.15.0.
- 지금 순서와 문구를 그대로 `src/next-steps.ts` 로 옮기고(아직 `src/index.ts` 는 쓰지 않음) `node --import tsx --test scripts/tests/next-steps.test.mjs`: 46건 중 3 통과, 43 실패, 건너뜀 0. 세 경우의 순서를 보는 30건(DB 5개 × `cp`·`copy` × 경우 3개)은 모두 실패했다. 통과한 3건은 설치 실패 때 설치가 맨 앞에 오는 것과, seed 가 비밀번호까지 채우는 MySQL·Oracle 에 비밀번호 줄이 없는 것이다.
- 고치지 않은 `src/index.ts` 로 저장소 밖에 프로젝트 셋을 만들어(질문의 답만 대신 주고 패키지는 실제로 설치) 화면을 봤다. 이슈의 표와 같다: 기존 DB(claude-mysql)는 schema 다음에 "접속 정보를 입력하세요", 샘플 데이터(claude-mongodb)는 seed 다음에 `.env` 복사, Docker 만(claude-oracle)은 접속 정보 줄이 없다.

### 2026-12-27 21:11 FIX 2. 코드 수정

- 원인: `setupSteps` 가 seed 를 `.env` 복사 앞에, 접속 정보 줄을 schema 뒤에 두었고, Docker 만 고른 경우의 접속 정보 줄은 없었다.
- `src/next-steps.ts` 의 `nextSteps()` 가 순서와 문구를 정하고 `src/index.ts` 가 쓴다. Docker 기동 → `.env` 복사 → seed → 접속 정보 → schema → start 순이고, 설치 실패 줄이 맨 앞, `cd` 줄이 그보다 앞인 것은 그대로다.
- 문구: Docker 만이면 DB 마다 `.env` 의 어느 항목에 `docker-compose.yml` 의 어느 값을 넣는지 세 줄로 적는다. 샘플 데이터면 MySQL·Oracle 은 확인만, MongoDB·PostgreSQL·MSSQL 은 비밀번호에 넣을 값을 적는다. 처음 쓴 `DB_USER_NAME = APP_USER` 는 그대로 옮겨 적을 수 있어 `DB_USER_NAME: APP_USER 의 값` 으로 바꿨다.
- 같은 테스트: 46건 중 46 통과, 실패 0, 건너뜀 0.

### 2026-12-27 21:11 FIX 3. 테스트·검사 통과

Windows 11, Node v26.15.0 에서 돌렸다.
- `scripts/check.sh`: 통과(시작 화면의 이름까지만. Windows 라서 첫 질문과 실행 권한은 확인하지 못했다). `scripts/check.sh templates`: 통과(달라진 템플릿 없음).
- `node --import tsx --test` 로 `next-steps`, `security-notice`, `windows-readme`, `gemini-install` 테스트: 89건 중 89 통과, 실패 0, 건너뜀 0.
- 고친 `src/index.ts` 로 저장소 밖에 FIX 1 과 같은 세 경우의 프로젝트를 만들어(패키지 실제 설치, 종료 코드 모두 0) 화면을 봤다. 기존 DB(claude-mysql): 복사 → 접속 정보 → schema → start. 샘플 데이터(claude-mongodb): Docker → 복사 → seed → 접속 정보 → schema → start. Docker 만(claude-oracle): Docker → 복사 → 접속 정보 → schema → start.
- 플랫폼을 darwin 으로 흉내 내 codex-postgresql 을 만들었다. 이때 설치가 실패해, `cp` 문구와 함께 `cd` → 설치 → Docker 순으로 나오는 것도 봤다. 실제 Mac 에서 본 것은 아니다.
- 확인하지 못함: 안내대로 Docker 를 띄우고 seed 와 schema 까지 실제로 돌리는 것(이 PC 에 Docker 가 없다).

### 2026-12-27 21:15 after 1. 테스트·검사와 검토

**검토.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 ffe6020820f55e0f55259f40a495a5a442aeb230 을 봤다. 약 2분. 지적 5개(중간 2, 낮음 3). 2개를 반영했다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | `src/next-steps.ts` 의 샘플 데이터 문구 | Windows 에서는 `npm run seed` 가 실패하므로 seed 가 채운다는 접속 정보가 채워지지 않는다. 기록에도 없다 | 사실, 범위 밖 | seed 가 Windows 에서 안 되는 것은 README.ko.md 에 적힌 #70 이고, 이 이슈에서 고치지 않기로 하고 받았다. 사용자는 이 줄 앞의 seed 에서 이미 실패를 본다. 기록과 PR 에 적는다 |
| Claude Code | `scripts/tests/next-steps.test.mjs` | 안내의 값이 틀려도 통과한다 | 적합, 반영 | 안내대로 넣은 값을 `docker-compose.yml` 에서 찾아 DB 마다 실제 접속 정보와 견준다. 계정이 `.env.example` 과 맞다는 전제도 본다 |
| Claude Code | `src/next-steps.ts` 의 MySQL·MSSQL | 데이터베이스를 먼저 만들라는 말이 없다 | 적합, 반영 | 두 compose 에 DB 이름이 없음. "데이터베이스를 먼저 만들고 그 이름"으로 고침 |
| Claude Code | README.ko.md, README.md 401~406행 | "로컬 DB 사용 시 (Docker)"의 명령에 `.env` 복사가 없이 seed 가 있다 | 사실, 범위 밖 | 읽어서 확인함. 이 이슈가 고치는 파일이 아니고 같은 때에 #367 이 README 를 고친다. PR 확인에서 알린다 |
| Claude Code | `src/next-steps.ts` 와 `src/windows-readme.ts` | DB 별 Docker 접속 정보가 두 곳에 있다 | 부적합 | 규칙 위반이 아니다. 저쪽은 `.env` 에 붙여 넣을 값(비밀번호 포함)이고, 터미널 안내는 비밀번호를 찍지 않고 compose 의 이름만 가리켜 모양이 다르다. 이쪽 값은 테스트가 compose 와 견준다 |

**반영.** 테스트가 실패할 수 있는지 `src/next-steps.ts` 를 여덟 가지로 하나씩 잘못 바꿔 보았고(MySQL 계정, MSSQL 계정, Oracle 서비스 이름, Oracle·MongoDB·PostgreSQL 의 비밀번호 출처, seed 가 채우는 DB 목록에 MSSQL 을 더함, MySQL 을 뺌) 여덟 번 모두 그 DB 의 테스트가 실패했다. `templates/windows/codex-mssql/.env.example` 의 계정을 바꿨을 때도 실패했다. 모두 되돌렸고 `cmp` 와 `git status` 로 확인했다.
반영 뒤 다시 돌린 결과: `next-steps` 테스트 41건(DB 마다 세 건을 두 건으로 합쳐 46 에서 줄었다) 통과. 관련 네 파일 84건 통과, 실패 0, 건너뜀 0. `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못했다), `scripts/check.sh templates` 통과(달라진 템플릿 없음).

지우거나 이름을 바꾼 파일과 함수는 없다. 더한 결정 기록도 없다.

### 2026-12-27 21:17 after 1. 테스트·검사와 검토

**뒤에 바뀐 것의 확인.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 ffe6020820f55e0f55259f40a495a5a442aeb230 뒤의 변경을 봤다. 약 1분 30초. 새 지적 1개(낮음).

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | `scripts/tests/next-steps.test.mjs` | Oracle 의 `APP_USER_PASSWORD` 를 `ORACLE_PASSWORD` 로 잘못 적어도 통과한다. 두 값이 compose 에서 같다 | 적합, 반영 | 가리키는 이름을 보는 테스트 1건을 더했다. 안내를 그렇게 바꾸면 그 테스트가 실패하는 것을 보고 되돌렸다(`cmp`) |

바로잡음: 앞 항목의 "Oracle 비밀번호 출처"는 `APP_USER` 로 바꿔 본 것이다. `ORACLE_PASSWORD` 로 바꾸는 실수는 그때의 테스트가 잡지 못했다.
다시 돌린 결과: `next-steps` 42건, 관련 네 파일 85건 통과, 실패 0, 건너뜀 0. `scripts/check.sh`(Windows 라서 첫 질문과 실행 권한은 확인하지 못했다), `scripts/check.sh templates`(달라진 템플릿 없음) 통과.

### 2026-12-27 21:18 after 1. 테스트·검사와 검토

**뒤에 바뀐 것의 두 번째 확인.** Claude Code 서브에이전트(claude-opus-5-6) 하나가 803fad7d409b2641728791726450a76320ce1935 뒤의 변경을 봤다. 지적 없음.
문구를 바꾼 MySQL 의 Docker 만 고른 경우를 실제 CLI 로 다시 만들어(패키지 실제 설치) 화면에 "데이터베이스를 먼저 만들고 그 이름"이 schema 앞에 나오는 것을 봤다. 만든 프로젝트는 지웠다.

### 2026-12-27 21:19 after 2. 커밋 · 푸시 · PR

작업 브랜치를 푸시하고 PR 을 만들었다: https://github.com/timonPark/database-chat/pull/370 (라벨 `risk:low`. 근거: 위험 기준 가운데 파급 범위 하나, 15개 조합 모두의 완료 안내 문구).

### 2026-12-27 21:24 after 3. PR 확인

알린 것: 화면 변화(완료 안내), CI 통과, 확인하지 못한 것(실제 Mac 의 화면, Docker 를 띄워 끝까지 실행), Windows 의 seed 한계, 범위 밖의 README 두 벌 "로컬 DB 사용 시 (Docker)" 절.
사용자: "이거 시연 가능한가?요" → 저장소 밖에서 실제 CLI(`dist/index.js`)를 새 터미널 창에 띄우고 질문에 자동으로 입력해 세 경우를 보였다. 창이 Wave 뒤에 가려져 한 번 올렸지만 올라오지 않아, 작업 표시줄에서 누를 곳을 알렸다. 창과 시연용 프로젝트는 정리했다.
사용자: "네 머지하세요" → 머지 승인. README 를 이슈로 등록할지는 따로 답하지 않아 등록하지 않는다.

### 2026-12-27 21:26 after 4. 추가 작업 또는 머지

승인 뒤의 커밋 43b44c480b96ff8c8520f7d4ddeacb09e4d47059 에서 CI(`check`)가 통과했고 `MERGEABLE` 이었다. 리뷰와 댓글은 0개다. `gh pr merge 370 --squash` 로 머지했다. `MERGED`, 머지 커밋 6be440a38f8481aa9f1a18cbc272802bdcb04799.

### 2026-12-27 21:27 after 5. 회고

겪은 일:
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: "이거 시연 가능한가?요": 제안 1. 원한 것은 말하지 않아도 바뀐 화면을 직접 보고 머지를 정하는 것이다
- 검토 지적(Windows 에서는 seed 가 접속 정보를 채우지 못함): 반영하지 않음, 범위 밖. PR 확인에서 알림
- 검토 지적(README 두 벌의 Docker 절): 반영하지 않음, 범위 밖. PR 확인에서 알림
- 검토 지적(접속 정보가 두 파일에 있음): 반영하지 않음, 부적합
- 테스트가 안내의 틀린 값을 두 번 놓쳐 검토가 잡음: 이 이슈에서 고침, 실수 문제집 항목 118
- before 4 에 복사된 파일이 0개인데 복사가 성공했다고 적음: 이 이슈에서 고침, 실수 문제집 항목 119
- 시연 창을 찾고 찍는 명령을 네 번 고쳐 돌림, `tail -2` 에 파일 둘을 주어 다시 돌림: 실수 문제집 항목 120

실수 문제집에서 찾은 낱말: 일회용(21, 24, 29, 30, 39, 47, 53, 102, 104, 111, 117), 단정·확인하지 않고(10, 22, 83, 110, 115), 테스트·통과·잡지·빈틈(테스트가 틀린 값을 놓친 항목은 없음), 시연(17, 33, 43, 54, 74, 75).

제안:
1. 워크플로우: 화면이 바뀐 PR 은 부탁을 기다리지 않고 시연하고, 그 결과와 함께 PR 확인을 부탁한다
   - 겪은 일: after 3 에서 바뀐 화면을 글로만 옮겨 확인을 부탁했고, 사용자가 물은 뒤에야 시연했다
   - 고칠 곳: `CLAUDE.md` "소통"의 시연 줄 앞에 "사용자가 보는 화면(터미널에 나오는 것도)이 바뀐 PR 은 부탁을 기다리지 않고 고친 뒤의 모습을 시연하고, 그 결과와 함께 PR 확인을 부탁한다. 이 이슈에서 같은 화면을 이미 시연했고 그 뒤로 바뀌지 않았으면 다시 띄우지 않는다."
   - 이미 막는가: 아니다. #335, #339, #347 은 시연을 어떻게 하는지만 정한다. after 3단계는 띄워 볼 수 있다고 알리라고만 한다
   - 환경 탓인가: 그렇다. 문서대로 해도 생긴다
   - 되풀이되는가: 그렇다. 터미널 화면이 바뀐 이슈의 PR 확인에서 시연을 부탁받은 것이 #309, #331, 이번이다. #221, #299, #306, #308, #317 에서도 물었지만 묻는 때나 변경의 종류가 달라 이 문구가 모두 막지는 못한다
   - 적절: 서브에이전트(claude-opus-5-6)의 반박을 버텼다. #309 회고에 비슷한 제안이 있었다. 처음 문구 "PR 확인 전에 시연부터 한다"는 창이 몇 시간 남고 고치기 전 앱을 돌리는 것이 위험하다고 반박됐고, 출력을 글로 붙이고 창은 닫아 두는 문구로 바꿨는데 지금 `CLAUDE.md` 에는 없다. 이번에는 돌린 결과를 글로 붙였는데도 부탁받았으므로 그 절충으로는 모자란다고 본다(추정). 고치기 전 앱은 돌리지 않는다. 남는 비용: 답이 올 때까지 창이 남는다(기록의 대기는 2분에서 4시간 27분)

올리지 않는 것:
- 테스트가 틀린 값을 놓침, 복사 0개를 성공으로 적음, 일회용 명령을 다시 돌림: 내 실수. 독립 검토의 "빠진 테스트"와 "사실이 아닌 주장" 항목이 앞의 하나를 잡았고, 나머지는 문서의 "근거를 함께 적는다"대로 했으면 생기지 않았다

### 2026-12-27 21:27 after 6. 최종 기록

결과: 완료 안내의 "Next steps" 를 적힌 순서대로 하면 세 경우 모두 `npm run schema` 보다 먼저 `.env` 에 접속 정보를 넣는다. Docker 를 고르면 넣을 값도 DB 에 맞춰 알린다. 안내는 `src/next-steps.ts` 가 만들고 `scripts/tests/next-steps.test.mjs`(42건)가 순서와 값을 본다. PR https://github.com/timonPark/database-chat/pull/370, 머지 커밋 6be440a38f8481aa9f1a18cbc272802bdcb04799.
확인하지 못함: 실제 Mac 의 화면, Docker 를 띄워 안내대로 seed 와 schema 까지 실행하는 것.
바로잡음: after 5 에 시연 창을 찾고 찍는 명령을 "네 번 고쳐 돌림"이라고 적었지만, 창을 찾지 못해 고친 것은 두 번이다.
