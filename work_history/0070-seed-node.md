# #70 [Windows] seeds/*/seed.sh (5종) → Node/tsx 크로스플랫폼 스크립트로 재작성

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/70 |
| 브랜치 | issue/70-seed-node |
| 이슈 카테고리 | FEAT |
| 시작 시간 | 2026-12-28 14:39 |
| 완료 시간 | 2027-01-01 15:24 |
| PR | https://github.com/timonPark/database-chat/pull/404 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-28 14:40 | 질문의 답 대기: Mac 앱의 seed 도 함께 Node 로 바꿀지 | 2026-12-28 15:49 |
| 2026-12-28 16:16 | PR 확인 대기: #404 를 머지할지 | 2027-01-01 15:22 |

## 이력

### 2026-12-28 14:40 before 1. 이슈 식별자 받기

사용자: "#70 이슈 시작해 주세요". 이슈 #70 하나.

### 2026-12-28 14:40 before 2. 이슈 읽기

본문과 댓글 1개를 읽었다. 막는 이슈 없음, 마일스톤 없음, 라벨 `platform:windows`(공통코드 라벨은 없음). 댓글(2026-12-27)은 `src/index.ts` 가 넣는 `"seed": "bash scripts/seed.sh"` 두 곳과 안내 문구도 함께 바꾸라고 적었다.

### 2026-12-28 14:40 before 3. 브랜치 생성

원래 폴더 `C:/Project/database-chat`(main). `origin/main` 18778b0 에서 worktree `../database-chat-70-seed-node`, 브랜치 `issue/70-seed-node` 를 만들었다. 먼저 한 작업은 없었다(`git worktree list`, `git branch -a`, `origin/main` 의 `work_history/` 에 70 없음).

### 2026-12-28 14:40 before 4. worktree 로 들어가기

준비 명령(`npm ci`, 옛 기록 복사)을 돌렸고 `git status --short` 에 아무것도 나오지 않았다.

### 2026-12-28 14:40 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. GitHub 프로젝트는 설정이 `없음` 이라 건너뛰었다.

### 2026-12-28 14:40 before 6. 브레인스토밍

되짚기: `npm run seed` 가 `bash scripts/seed.sh` 라 Windows 의 PowerShell·cmd 에서 bash, curl, unzip, openssl, sed, awk 가 필요하다. Node 와 Docker CLI 만으로 돌게 한다. 화면은 터미널 출력과 만든 앱의 README 다.

확인한 사실:
- 이 PC 의 Docker Desktop 4.103.0 엔진이 돈다(`docker version`). DB 포트 다섯은 비어 있다. 실제 Docker 로 확인할 수 있다.
- 샘플 데이터 주소 다섯은 모두 200 이다. MongoDB 아카이브는 398MB 로, 스크립트가 적은 "~50MB" 와 다르다.
- 템플릿 30개 모두 `tsx` 가 이미 있고 Node 22.13 이상을 요구한다. 새 패키지 없이 만들 수 있다.

어긋남:
- 이슈의 수용 조건은 Windows·macOS·Linux 모두인데, `docs/windows-platform-spec.md` 10절은 Windows 템플릿에만 `scripts/seed.ts` 를 넣는 방향을 "미결정"으로 적었다. Mac 과 Windows 를 한 이슈에서 함께 고칠지는 사용자만 정한다. 여쭙고 멈춘다.

단계가 끝나지 않음.

### 2026-12-28 15:51 before 6. 브레인스토밍

사용자: "윈도우 관련만 하시고 mac은 별도의 이슈를 만드세요". Mac 은 #403(REFACTOR, #70 이 막음)으로 등록했고 #70 에 댓글로 범위를 남겼다. 이슈 하나만 만들라는 말이라 에픽은 만들지 않았다.

만들 것:
- Windows 앱의 `npm run seed` 가 `tsx scripts/seed.ts` 를 실행한다. DB 5종의 `seeds/<db>/seed.ts` 와 함께 쓰는 `seeds/shared/docker-seed.ts`. 필요한 것은 Node 와 Docker CLI 뿐이다.
- 넣는 데이터와 `.env`(MySQL 은 `.credentials` 도)에 채우는 값은 `seed.sh` 와 같다.
- Windows 앱의 README, 저장소 README 둘, `WINDOWS_SETUP` 둘, `docs/test-cases/README.md`, Windows 규격 10절.
- `.credentials` 를 Windows MySQL 템플릿의 `_gitignore` 에 넣는다(비밀번호가 든 파일이 Windows 에 새로 생긴다).

만들지 않을 것: Mac 앱의 seed(#403). 템플릿이 없는 조합의 경로(`AVAILABLE_COMBOS` 에 15개가 모두 있어 지금은 돌지 않는다). 15개 조합의 전체 확인(#75).

구현 방법: `seeds/` 에 두고 스캐폴더가 Windows 템플릿일 때만 복사한다. 템플릿 폴더에 두면 샘플 데이터를 고르지 않은 앱에도 들어가고 #403 이 다시 옮겨야 한다. 스크립트에 OS 분기는 없다. zip 은 Node 의 zlib 으로 푼다(`adm-zip` 을 더하면 모든 앱에 패키지가 는다). Oracle 은 git clone 대신 쓰는 SQL 파일 셋만 받는다. 지금 쓰이지 않는 `seeds/mongodb/seed.ts` 를 대신하고, 그것만 읽던 `sample.json` 은 지운다.

완료 기준과 확인 수단:
- Windows 에서 스캐폴드한 앱 5종에서 `npm run seed` 성공: 이 PC 의 진짜 Docker, PowerShell 로 실행
- `.env` 와 `.credentials` 가 채워지고 그 값으로 DB 에 접속됨: 앱의 `extract-schema.ts` 로 확인
- bash, curl, unzip, openssl, sed, awk, git 없이 돔: PATH 에 node 와 docker 만 둔 테스트
- 컨테이너가 꺼졌거나 내려받기, 적재가 실패하면 0 이 아닌 코드로 끝나고 `.env` 가 그대로: 가짜 docker 테스트
- Mac 앱이 만들어지는 결과는 그대로: 바꾸기 전후의 스캐폴드 결과를 비교

카테고리: FEAT. Windows 에서 되지 않던 동작을 새로 만든다.

### 2026-12-28 15:51 before 7. 이슈 카테고리 확정

FEAT. 붙어 있던 공통코드 라벨이 없어 `FEAT` 를 붙였다.

### 2026-12-28 15:51 before 8. 과거 기록 확인

`grep -ln seed work_history/*.md`: 겹치는 것은 0369-next-steps-env-order.md(`.env` 복사가 seed 보다 먼저), 0073-line-endings.md(줄 끝), 0076-windows-docs.md(Windows 앱 README). seed 를 Node 로 바꾼 기록은 없다.

### 2026-12-28 15:51 before 9. 플랜 작성

1. `scripts/tests/windows-seed.test.mjs`: 진짜 스캐폴더로 만든 앱에서 가짜 docker 와 가짜 내려받기로 seed 를 돌린다. 실패를 본다.
2. `seeds/shared/docker-seed.ts`, `seeds/<db>/seed.ts` 5개, `src/index.ts` 의 Windows 분기. 테스트 통과.
3. README 생성(`src/windows-readme.ts`)과 그 테스트, 문서.
4. 진짜 Docker 로 5종 확인. Mac 스캐폴드 결과가 바꾸기 전과 같은지 비교. 띄운 컨테이너, 볼륨, 이미지는 치운다.

### 2026-12-28 15:59 FEAT 1. TDD

`scripts/tests/windows-seed.test.mjs` 24개를 먼저 썼다. 구현 전: 18개 실패(`ERR_MODULE_NOT_FOUND ... scripts\seed.ts`), 6개 통과. 통과한 6개 가운데 "데이터를 넣다 실패하면" 5개는 파일이 없어 우연히 통과한 것이라, 가짜 docker 의 오류가 나왔는지도 보게 조였다. 나머지 하나(샘플 데이터를 고르지 않은 앱에는 seed 가 없다)는 지금도 맞는 동작이다.

구현: `seeds/shared/docker-seed.ts`, `seeds/<db>/seed.ts` 5개, `src/index.ts` 의 `generateNodeSeedScript`, `src/windows-readme.ts` 의 샘플 데이터 안내. 24개 통과.

`seed.sh` 와 일부러 다르게 한 것:
- MySQL 의 새 비밀번호를 화면에 찍지 않는다(`.credentials` 와 `.env` 에만 쓴다). 명령줄에도 넣지 않는다.
- 컨테이너가 준비되기를 끝없이 기다리지 않고 5분 뒤 멈춘다. 받다 만 파일을 남기지 않는다. sqlcmd 의 쿼리 오류를 실패로 본다(`-b`).
- Oracle 은 git clone 대신 SQL 파일 셋만 받는다.

바꾼 설정: Windows 규격 10절이 "미해결"이 아니게 되어 `CLAUDE.md` 의 "확인하지 못한 사실"을 `없음` 으로 고쳤다.

실수: Mac 템플릿용 테스트(`mongo-sensitive-fields.test.mjs`)까지 이 PC 에서 돌려 5개가 실패했고, 가짜 대신 이 PC 의 진짜 agy 를 불렀다(오류 문구로 확인). 이번 변경과 상관없어 멈추고, 변경에 닿는 테스트만 돌렸다.

### 2026-12-28 16:05 FEAT 2. 테스트·검사 통과

- `scripts/check.sh` 통과(Windows 라서 시작 화면의 이름까지만), `scripts/check.sh templates` 통과(windows 의 claude·codex·gemini-mysql, 오류 0건).
- `windows-seed` 24, `windows-readme` 17, `next-steps` 42, `line-endings` 3, `windows-bat` 105, `compose-template` 10 통과. 건너뜀 0.
- Mac: claude 앱 5종을 샘플 데이터가 있을 때와 없을 때로 만들어 `origin/main` 의 스캐폴더와 비교. 파일 249개가 모두 같다. Mac 에서 실행해 보지는 않았다.

### 2026-12-28 16:05 FEAT 3. 실제 확인

이 PC(Windows 11, Docker Desktop 4.103.0, Node 26.15.0)에서 저장소 밖에 새로 만든 앱 5개를 README 대로 돌렸다: `docker compose up -d` → `.env` 복사 → PowerShell 에서 `npm.cmd run seed`(PATH 에는 node, docker, System32, PowerShell 폴더만) → `.env` 의 계정으로 `extract-schema.ts`.

| 앱 | seed | 목록 | 추출 |
|---|---|---|---|
| claude-mysql | 0 | 23개(뷰 포함) | 됨 |
| codex-postgresql | 0 | 15개 | 됨 |
| claude-mssql | 0 | 12개 | 됨 |
| gemini-oracle | 0 | 7개 | 됨 |
| claude-mongodb | 0 | 23개, 문서 425367건, 실패 0건 | 됨 |

- MySQL 과 Oracle 은 seed 가 채운 값 그대로, 나머지 셋은 README 대로 비밀번호만 넣고 접속했다.
- 이미 데이터가 있는 DB 에 다시 돌려도 된다(MySQL, PostgreSQL, MSSQL, Oracle. MongoDB 는 다시 돌리지 않았다).
- 진짜 컨테이너를 끄고 돌리면(PostgreSQL) 띄우는 명령을 알리고 1 로 끝나며 `.env` 가 그대로다.
- 여기서 찾아 고친 것: 내려받는 파일 이름에 임시 번호가 붙어 보였다(테스트를 더해 고치기 전 5개 실패를 봤다). PostgreSQL 의 필요 없는 NOTICE 를 껐다.

`npm run schema` 와 채팅(LLM 호출)은 이 이슈가 바꾸지 않아 돌리지 않았다. `run-cases.mjs` 도 같은 이유로 돌리지 않았다. 전체 확인은 #75.

### 2026-12-28 16:11 after 1. 테스트·검사와 검토

검토: Claude Code 서브에이전트(Claude Opus 5.6), 약 4분. 검토한 커밋 0f219b4. 높음 0, 중간 2, 낮음 7.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude | `seeds/shared/docker-seed.ts` `save` | 받다가 끊기면 `terminated` 만 나온다 | 적합, 반영 | 고치기 전 새 테스트 5개 실패(DB 마다 "받다가 끊겨도 주소와 이유를 알리고") |
| Claude | `seeds/shared/docker-seed.ts` `updateEnv` | `.env` 가 없으면 채울 값을 알 수 없다 | 적합, 반영 | 고치기 전 새 테스트 5개 실패(".env 가 없으면 채울 값을 알린다"). MySQL 의 비밀번호는 값 대신 `.credentials` 를 가리킨다 |
| Claude | `WINDOWS_SETUP` 둘 | Docker Desktop 이 꺼졌을 때의 문구가 다르다 | 적합, 반영 | 그때의 문구는 `docker ps 가 실패했습니다` 다. 항목을 나눴다 |
| Claude | `templates/mac/*-mysql/_gitignore` | Mac 앱도 `.credentials` 가 git 에서 빠지지 않는다 | 사실, 범위 밖 | Mac 은 이 이슈에서 고치지 않는다. PR 확인에서 알린다 |
| Claude | README 둘, `codex/spawn.md` | 비밀번호가 든 파일 목록에 `seed.ts` 가 없다. `@.credentials` 는 막지 않는다 | 적합, 문서만 반영 | 목록에 Windows 의 `seed.ts` 를 더했다. `@파일` 을 막지 않는 것은 README 에 이미 적힌 한계이고, 막는 범위는 사용자가 정한다 |
| Claude | `CLAUDE.md` 설정 표 | `없음` 이라 RESEARCH 가 고칠 문서를 알 수 없다 | 부적합 | 스니펫이 허용하는 값이고, 없으면 이슈 기록에 남긴다 |
| Claude | `CLAUDE.md` "구조" 절 | `seeds/shared/` 가 적히지 않았다 | 적합, 반영하지 않음 | 규칙 문서라 사용자에게 PR 확인에서 알린다 |
| Claude | `src/windows-readme.ts`, `next-steps` | 계정까지 채우는 DB 목록이 둘이고, 테스트가 `seed.sh` 만 본다 | 적합, 반영 | `SEED_FILLS_ACCOUNT` 하나로 쓰고, 테스트가 `seed.sh` 와 `seed.ts` 가 같은지 본다 |
| Claude | `windows-seed.test.mjs` `zip` | 20줄을 넘는다 | 적합, 반영 | 머리 부분을 만드는 `record` 를 나눴다 |

반영한 뒤: `windows-seed` 34, `windows-readme` 와 `next-steps` 59 통과, 건너뜀 0. `scripts/check.sh`, `scripts/check.sh templates`(3개) 통과. 진짜 Docker 에서 MySQL 과 Oracle 의 seed 와 추출을 다시 돌려 성공했다. 나머지 셋은 바뀐 공용 파일로 다시 돌리지 않았다.

### 2026-12-28 16:14 after 1. 뒤에 바뀐 것의 확인

서브에이전트(Claude Opus 5.6)가 `git diff 0f219b4` 를 확인했다. 반영하지 않은 것도, 깨뜨린 것도 없고 낮음 3건. 모두 적합해 고쳤다.

- `next-steps.test.mjs` 의 `seed.sh` 와 `seed.ts` 비교가 실패하는 것을 기록에 적지 않았다: 확인한 쪽이 사본의 `seeds/mysql/seed.ts` 에서 `DB_USER_PASSWORD` 를 빼니 mysql 테스트 1개가 실패했다.
- README 둘의 `scripts/seed.ts` 가 macOS·Linux 항목에 들어갔다: `@파일` 항목으로 옮겼다.
- 연결이 거부되면 이유가 빈 괄호로 나온다: 테스트를 더해 실패(1개)를 보고 고쳤다. `windows-seed` 35 통과.

첫 검토 뒤 진짜 Docker 로 PostgreSQL, MSSQL, MongoDB 도 다시 돌려 seed 와 추출이 성공했다.

### 2026-12-28 16:15 after 2. 커밋 · 푸시 · PR

https://github.com/timonPark/database-chat/pull/404 . 라벨 `risk:medium`(파급 범위, 민감도).

### 2026-12-28 16:16 after 3. PR 확인

마지막 확인(서브에이전트, Claude Opus 5.6): 지적 없음. CI `check` 통과. 터미널 창에서 claude-mysql 앱의 `npm run seed` 를 시연했고 창은 닫혔다. 단계가 끝나지 않음.

### 2027-01-01 15:18 after 3. PR 확인

사용자: "해당 이슈 시연 가능해요?". 새로 스캐폴드한 Windows 앱 5개를 진짜 Docker 로 띄우고 터미널 창에서 `npm.cmd run seed` 를 하나씩 시연했다(DB 마다 seed 파일이 달라 다섯. claude-mysql, codex-postgresql, gemini-oracle, claude-mssql, codex-mongodb).

- 네 앱은 종료 코드 0. claude-mysql 은 시연 스크립트의 실수로 종료 코드를 남기지 못해, DB 에서 `film` 1000행과 `dbuser` 의 SELECT 권한을 확인했다.
- 받아 둔 샘플 파일을 썼다. 내려받기는 이번에 다시 보이지 않았다.
- 창은 닫았고 컨테이너, 볼륨, 임시 폴더는 지웠다. 단계가 끝나지 않음: 머지할지 답을 기다린다.

### 2027-01-01 15:22 after 3. PR 확인

사용자: "머지해주세요". 머지 승인.

### 2027-01-01 15:24 after 4. 추가 작업 또는 머지

PR #404 의 리뷰와 댓글은 0개. 기록 커밋을 푸시한 뒤 CI `check` 통과, `MERGEABLE` 을 보고 `gh pr merge 404 --squash` 로 머지했다. 상태 `MERGED`, `main` 의 커밋 8940c2f377d728b87dce01d37312fe3f1bcc6afe.

2026-12-28 에 이 이슈로 받은 Docker 이미지 5개와 `%TEMP%\create-database-chat-seed` 의 샘플 파일 7개를 지웠다.

### 2027-01-01 15:24 after 5. 회고

근거: 이 기록, 이번 대화, 2026-12-28 세션의 대화 기록.

겪은 일:
- 중단: Mac 앱도 함께 바꿀지 여쭘. 사용자: "윈도우 관련만 하시고 mac은 별도의 이슈를 만드세요": 올리지 않음, 정해진 멈춤
- 중단: PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: "해당 이슈 시연 가능해요?". 2026-12-28 에는 다섯 가운데 하나만 보였다: 올리지 않음, 내 실수. 실수 문제집 항목 164
- 반영하지 않은 지적, `CLAUDE.md` 설정 표의 `없음`: 올리지 않음, 부적합
- 반영하지 않은 지적, `CLAUDE.md` "구조" 절의 `seeds/shared/`: PR 확인에서 알림
- 반영하지 않은 지적, Mac MySQL 앱의 `_gitignore` 에 `.credentials` 가 없음: PR 확인에서 알림
- npm 배포 파일에 `seeds/` 와 `docker/` 가 없음: PR 확인에서 알림
- 여러 단계의 기록을 한 명령으로 적음(세 번): 올리지 않음, 내 실수. 실수 문제집 항목 163
- Mac 템플릿용 테스트를 이 PC 에서 돌림: 올리지 않음, 되풀이된 근거 없음(문제집에서 "Mac 템플릿", "agy" 로 찾음). 실수 문제집 항목 165
- 시연 창 스크립트를 첫 앱에서 고침: 올리지 않음, 내 실수. 실수 문제집 항목 166
- import 한 줄이 들어가지 않아 검사를 다시 돌림: 이 이슈에서 고침. 실수 문제집 항목 167

제안: 없음

올리지 않는 것:
- 시연할 앱을 덜 고른 일: 내 실수. `CLAUDE.md` "소통"의 규칙(#394)이 그날 먼저 들어와 있었고, 그대로 했으면 생기지 않았다
- 기록을 몰아 적은 일: 내 실수. 규칙과 스크립트의 안내가 이미 있다
- Mac 템플릿용 테스트를 돌린 일: 한 번뿐이고 다시 생길 근거가 없다
- 시연 창 스크립트의 오류: 내 실수. 먼저 한 번 돌려 봤으면 생기지 않았다

### 2027-01-01 15:24 after 6. 최종 기록

결과: Windows 에서 만든 앱의 `npm run seed` 가 DB 5종 모두 bash 없이 Node 와 Docker 만으로 샘플 데이터를 넣고 `.env` 를 채운다. 2026-12-28 과 2027-01-01 에 이 PC 의 진짜 Docker 에서 확인했다.

확인하지 못함: Mac 에서의 실행, Windows 10. Mac 앱은 #403 에서 바꾼다.

실수 문제집 163~167 을 더했다.
