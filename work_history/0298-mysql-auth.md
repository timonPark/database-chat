# #298 Mac MySQL 템플릿이 새로 설치한 mysql2 로 MySQL 8 에 접속하지 못하는 문제 수정

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/298 |
| 브랜치 | issue/298-mysql-auth |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-23 17:40 |
| 완료 시간 | 2026-12-23 17:50 |
| PR | https://github.com/timonPark/database-chat/pull/301 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|

## 이력

### 2026-12-23 17:40 before 5. 이슈 기록 생성 · 진행 표시

298번. 라벨 FIX, 막는 이슈 없음, 부모 에픽 #297. worktree 는 origin/main(30ed94f)에서 만듦. 원래 폴더는 `/Users/2309-n0018/Project/database-chat`. 준비 명령 성공, `git status --short` 출력 없음. GitHub 프로젝트는 설정이 `없음`.

### 2026-12-23 17:40 before 6. 브레인스토밍

- 되짚기: 새로 설치한 Mac MySQL 프로젝트가 MySQL 8 에 붙지 못한다. 같은 컴퓨터면 바로 붙고, 다른 컴퓨터면 사용자가 `.env` 로 허용할 때만 붙어야 한다. 원격은 허용을 직접 정한다는 것은 사용자가 2026-12-23 등록할 때 정함.
- 닿는 곳: `templates/mac/{claude,codex,gemini}-mysql/server.ts`, `seeds/mysql/extract-schema.ts`, `seeds/mysql/generate-erd.ts`(Mac 스캐폴드의 `scripts/` 로 복사됨. Windows 템플릿은 자기 사본이 있어 덮이지 않음).
- 여쭐 것: 없음.
- 만들 것: 판정과 안내를 담은 `scripts/mysql-auth.ts`(세 템플릿에 같은 파일. 이미 `history-db.ts` 등이 이렇게 있음), 접속하는 다섯 곳에서 사용, `mysql2` 하한을 옵션이 있는 버전으로 올림, `.env.example`·README·`2. database/MySQL/connection.md` 설명, 테스트. 내놓는 것: `DB_ALLOW_PUBLIC_KEY_RETRIEVAL`, 안내 문구와 판정 방식.
- 만들지 않을 것: Windows 템플릿(#299), TLS 설정, CLI 변경, 서버가 뜬 뒤의 오류 처리 변경.
- 확인 수단: 임시 `mysql:8.0` 컨테이너(빈 포트, 127.0.0.1 에만 염)에서 매번 `FLUSH PRIVILEGES` 로 캐시를 비우고 접속. 원격 주소는 이슈의 LAN 주소 대신 `127.1` 을 쓴다: 같은 곳으로 가지만 "같은 컴퓨터" 목록에 없는 주소라 판정이 같고, 임시 DB 를 LAN 에 열지 않아도 된다.
- 카테고리: FIX.

### 2026-12-23 17:40 before 7. 이슈 카테고리 확정

FIX. 이슈의 라벨과 같다.

### 2026-12-23 17:40 before 8. 과거 기록 확인

`0289-dev-servers.md` (이 오류를 찾은 곳). 같은 문제를 다룬 기록은 없음 (찾은 낱말: mysql2, caching_sha2).

### 2026-12-23 17:40 before 9. 플랜 작성

1. 실패하는 테스트 `scripts/tests/mysql-auth.test.mjs` → 고치기 전 실패 확인
2. `mysql-auth.ts` 와 접속하는 다섯 곳 → 테스트 통과
3. 문서와 `.env.example`
4. `scripts/check.sh && scripts/check.sh templates`, 확인용 서버로 claude-mysql, `run-cases.mjs`
5. 독립 검토, PR

### 2026-12-23 17:44 FIX 1. 버그 재현 대기

테스트로 재현하는 버그라 멈추지 않음. 고치기 전 코드로 `node --test scripts/tests/mysql-auth.test.mjs`: 0 통과, 36 실패. 서버 출력 `MySQL 연결 실패: Server requested authentication using caching_sha2_password, which needs the server's RSA public key...`. "비밀번호가 틀리면" 테스트도 실패한 것은 비밀번호를 확인하기 전에 이 오류로 막히기 때문이다.

### 2026-12-23 17:44 FIX 2. 코드 수정

- 원인: `mysql2` 최신판이 TLS 없는 연결에서 공개키 받기를 기본으로 막음. 2026-12-23 임시 MySQL 에서 3.25.0 은 접속됨, 3.26.7 은 거부됨. 그 사이 버전은 재지 않음.
- `scripts/mysql-auth.ts` 를 세 템플릿에 더하고(같은 파일), 서버 셋과 seeds 스크립트 둘이 씀. `mysql2` 는 `^3.27.0` (시험한 버전).
- 스크립트 둘은 접속에 실패하면 스택 대신 한 줄 메시지로 끝난다(종료 코드는 1 그대로).
- 문서: `.env.example` 셋, README.ko.md, README.md, gemini-mysql README, `2. database/MySQL/connection.md`.

### 2026-12-23 17:44 FIX 3. 테스트·검사 통과

- `mysql-auth.test.mjs` 36 통과, 0 실패, 0 건너뜀. 임시 사본에서 `=== 'true'` 판정과 오류 코드 구분(codex 만)을 빼면 12개 실패.
- `scripts/check.sh` 0. `scripts/check.sh templates`: mac 의 claude·codex·gemini-mysql 타입 검사 통과. `dev-servers.test.mjs` 10 통과.
- `scripts/dev-servers.sh start claude-mysql` 로 새로 만든 앱에 `run-cases.mjs --db mysql`: 27 통과, 실패 0. 사용자의 DB 는 인증이 이미 캐시됐을 수 있어 이 결과는 버그 수정의 증거가 아니라 조회 동작이 그대로라는 증거다. codex-mysql, gemini-mysql 은 준비된 테스트 폴더가 없어 run-cases 를 돌리지 않음.

### 2026-12-23 17:44 after 1. 테스트·검사와 검토

검사는 FIX 3 의 결과. 내놓는 것(`DB_ALLOW_PUBLIC_KEY_RETRIEVAL`, 안내 문구와 판정 방식) 있음. 지우거나 이름을 바꾼 것 없음. 독립 검토를 맡긴다. 단계가 끝나지 않음.

### 2026-12-23 17:47 after 2. 커밋 · 푸시 · PR

사용자: PR 올리세요
독립 검토가 끝나기 전에 사용자의 요청으로 PR https://github.com/timonPark/database-chat/pull/301 을 먼저 만듦. 라벨 `risk:medium`.

### 2026-12-23 17:47 after 1. 테스트·검사와 검토

검토: Claude Code 서브에이전트 (Claude Opus 5.6), 약 2분, 커밋 b15495b9cd828a03793dbf60fe75e9b5407a2b70. 지적 5개, 높음 없음.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | src/index.ts:1240 | CLI 가 만드는 README 에 새 설정이 없고, 템플릿 README 의 설명은 덮어써짐 | 적합, 반영 | MySQL 이고 Windows 가 아닐 때 README 표에 넣음(Windows MySQL 템플릿에는 README 가 없어 같은 코드로 만들어짐). 새로 만든 claude-mysql README 에서 확인. before 6 의 "CLI 변경 안 함"을 이 한 곳만 바꿈 |
| Claude Code | 이 기록 | FIX 1~3, after 1 을 한꺼번에 적어 시각이 단계가 끝난 때가 아님 | 적합, 여기서 바로잡음 | before 5~9, FIX 1~3, after 1 은 각각 한 번에 몰아 적었다. 적힌 시각은 적은 시각이다 |
| Claude Code | mysql-auth.test.mjs:88 | 비밀번호가 틀린 경우 말고는 출력에 비밀번호가 없는지 보지 않음 | 적합, 반영 | 모든 실행에서 확인. codex 사본이 비밀번호를 찍게 하면 3개 실패 |
| Claude Code | mysql-auth.test.mjs:71 | 셸의 같은 이름 변수에 흔들리고 `.env` 를 읽는 길을 시험하지 않음 | 적합, 반영 | 설정을 `.env` 파일로 쓰고 셸의 `DB_*` 와 `PORT` 를 뺌. 셸에 `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` 를 두고 36 통과 |
| Claude Code | connection.md:126 | 새 템플릿 체크리스트에 새 옵션이 없음 | 적합, 반영 | 1번과 3번에 더함 |

반영 뒤: `mysql-auth.test.mjs` 36 통과, 0 실패, 0 건너뜀. `scripts/check.sh` 0, `scripts/check.sh templates` Mac MySQL 셋 통과. 확인용 서버로 claude-mysql 이 뜨고 꺼짐. 접속 코드는 바뀌지 않아 `run-cases.mjs` 는 다시 돌리지 않음.
뒤에 바뀐 것의 확인을 맡긴다. 단계가 끝나지 않음.

### 2026-12-23 17:49 after 3. PR 확인

사용자: 머지해주세요
머지를 승인함. 뒤에 바뀐 것의 확인이 끝나기 전이라, 그 결과는 머지 뒤에 받아 처리한다.

### 2026-12-23 17:50 after 4. 추가 작업 또는 머지

PR #301 을 squash 머지함. 상태 `MERGED`, 커밋 66bf70a14194b08378abbc34858f9af1f28534ef.
뒤에 바뀐 것의 확인(Claude Code 서브에이전트, Claude Opus 5.6, 커밋 36003d24eb4db9a39a2c8b567cb77d99079b5381): 지적 없음. 머지 뒤에 결과를 받음.

### 2026-12-23 17:50 after 5. 회고

겪은 일:
- 중단: 없음
- 사용자: "PR 올리세요"(검토가 끝나기 전): 올리지 않음, 이 이슈의 진행에 관한 부탁
- 사용자: "아니 회고 제안이 있냐고요?": 묻는 것에 예/아니요로 먼저 답하지 않음. 실수 문제집 항목 4 와 같은 실수
- 반영하지 않은 지적: 없음
- 여러 단계의 기록을 몰아 적음: 실수 문제집 항목 11
- 덮어써지는 README 에 설명을 넣음: 실수 문제집 항목 12, 이 이슈에서 고침
- 빈틈: 셸 변수에 흔들리는 테스트, 체크리스트 누락: 이 이슈에서 고침

제안: 없음

올리지 않는 것:
- 몰아 적은 기록: 이미 규칙이 있는데 따르지 않은 내 실수. 문제집에서 찾은 낱말: 기록, 시각, 몰아 (같은 실수 없음)
- 덮어써지는 README: 한 번뿐이고 다시 생길 근거가 없음. 문제집에서 찾은 낱말: 덮어, README (같은 실수 없음)
- 답을 먼저 하지 않은 것: 이미 규칙이 있는데 따르지 않은 내 실수. 항목 4

### 2026-12-23 17:50 after 6. 최종 기록

결과: 새로 만든 Mac MySQL 프로젝트가 같은 컴퓨터의 MySQL 8 에 설정 없이 접속한다. 다른 컴퓨터는 `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` 일 때만. Windows 는 #299.
