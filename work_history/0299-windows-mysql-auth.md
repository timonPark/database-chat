# #299 Windows MySQL 템플릿이 새로 설치한 mysql2 로 MySQL 8 에 접속하지 못하는 문제 수정

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/299 |
| 브랜치 | issue/299-windows-mysql-auth |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 08:10 |
| 완료 시간 | 2026-12-24 18:20 |
| PR | https://github.com/timonPark/database-chat/pull/341 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 08:11 | Mac 의 임시 MySQL 8.0(3307)과 임시 비밀번호를 기다림 | 2026-12-24 17:39 |
| 2026-12-24 18:16 | PR 확인을 기다림 | 2026-12-24 18:18 |

## 이력

### 2026-12-24 08:10 before 5. 이슈 기록 생성 · 진행 표시

299번. 라벨 FIX, 막는 이슈 #298 은 CLOSED, 부모 에픽 #297, 댓글 없음. worktree 는 origin/main(ff6383867bc9547ea98d0e02d743ff43283679fb)에서 만듦. 원래 폴더는 `C:\Project\database-chat`. 준비 명령 성공, `git status --short` 출력 없음. GitHub 프로젝트는 설정이 `없음`.

### 2026-12-24 08:11 before 6. 브레인스토밍

- 되짚기: 새로 설치한 Windows MySQL 프로젝트가 MySQL 8 에 처음 접속하지 못한다. 같은 컴퓨터면 바로 붙고, 다른 컴퓨터면 사용자가 `.env` 로 허용할 때만 붙어야 한다. 판정과 문구는 #298 의 `mysql-auth.ts` 와 같게 한다.
- 닿는 곳: `templates/windows/{claude,codex,gemini}-mysql` 의 `server.ts`, `scripts/extract-schema.ts`, `scripts/generate-erd.ts`. 스크립트 둘은 세 템플릿에서 내용이 같다(`md5sum`). Windows 스캐폴드는 템플릿의 파일을 남기고 `package.json` 의 이름과 `erd` 스크립트만 바꾼다(`src/index.ts` 를 읽음).
- 어긋남: 에픽은 이 이슈의 파일을 `templates/windows/*-mysql/` 로 정했다. 그런데 `src/index.ts` 1248줄에 "Windows 템플릿은 아직 이 설정을 읽지 않는다 (#299)"가 있고 README.md, README.ko.md 는 "Mac 의 MySQL 만", `2. database/MySQL/connection.md` 는 "Mac 템플릿은"이라고 적어, 고치고 나면 틀린 말이 된다. 이 네 곳의 그 줄만 함께 고친다.
- 구현 방법: Mac 의 `mysql-auth.ts` 를 세 템플릿에 그대로 복사하고 접속하는 아홉 곳에서 쓴다. `mysql2` 는 Mac 과 같은 `^3.27.0`(지금 최신판). 세 템플릿의 공용 파일로 빼지 않는다: 템플릿은 저마다 완결된 폴더다.
- 만들 것: 위의 것, `.env.example` 주석, Windows 용 테스트. 내놓는 것: `.env` 의 `DB_ALLOW_PUBLIC_KEY_RETRIEVAL`(`true` 일 때만 허용).
- 만들지 않을 것: Mac 템플릿과 `seeds/mysql/`, TLS 설정, 서버가 뜬 뒤의 오류 처리, 채팅 화면 문구. `scripts/tests/mysql-auth.test.mjs`(Mac, Docker)는 여기서 돌려 볼 수 없어 고치지 않고 Windows 용을 따로 만든다.
- 완료 기준: 이슈의 넷.
- 확인 수단: 이 PC(Windows 11)에서 세 템플릿을 설치하고, 접속마다 `FLUSH PRIVILEGES` 로 캐시를 비운 임시 MySQL 8.0 에 접속한다. 다른 주소는 Mac 의 실제 주소, `127.0.0.1` 은 이 PC 의 작은 중계로 본다. 고친 앱의 `run-cases.mjs` 는 임시 MySQL 에 sakila 를 넣어 돌린다.
- 모자란 것: 캐시를 비울 권한이 있는 임시 MySQL. Mac 의 3307 은 닫혀 있다(2026-12-24 두 번 접속해 봄, 3306 은 열림). DB 는 Mac 의 것을 쓰기로 사용자가 정했으므로 사용자에게 부탁한다.
- 카테고리: FIX.
단계가 끝나지 않음.

### 2026-12-24 12:25 before 6. 브레인스토밍

사용자: 그래서 저에게 말하고 싶은게 뭐에요?
부탁 하나에 진행 계획과 고칠 파일 목록까지 붙여 길게 적었다. 부탁만 다시 짧게 말한다.
단계가 끝나지 않음.

### 2026-12-24 12:26 before 6. 브레인스토밍

사용자: 그럼 이건 그냥 여기서 정리할께요 다른곳에서 진행하겠습니다
이 세션은 여기서 멈춘다. 코드는 고치지 않았고 버그도 재현하지 않았다. 임시 MySQL 은 받지 못했다. 이어서 할 때는 캐시를 비울 수 있는 MySQL 8.0 을 먼저 갖추고 이 단계부터 잇는다.
단계가 끝나지 않음.

### 2026-12-24 17:40 before 6. 브레인스토밍

- 재개: worktree 를 origin/main(4e7edeea 로 시작하는 커밋, `git log --oneline -1` 의 4e7edee)으로 ff 하고 준비 명령을 다시 돌림. `git status --short` 에는 이 기록만 나옴. 임시 MySQL 은 이 PC 에 내려받아 쓴다(사용자가 2026-12-24 허락).
- 앞의 06 항목(2026-12-24 08:11)의 만들 것, 만들지 않을 것, 완료 기준은 그대로다. `src/index.ts` 의 주석은 지금 1249줄.
- 확인 수단을 바꿈: MySQL 8.0.46 zip 을 세션 임시 폴더에 풀어 `mysqld` 를 직접 띄운다. `127.0.0.1` 과 `127.0.0.2` 에만 묶고, `127.0.0.2` 가 "그 밖의 주소"를 대신한다. 실제로는 같은 컴퓨터의 주소다. 테스트는 푼 폴더를 `MYSQL_HOME` 으로 받는다.
- 다시 확인한 것: `npm view mysql2 version` 은 3.27.0. `schema.bat` 은 `npm run schema` → `generate-schema.ts` → `extract-schema.ts`, `erd.bat` 은 `npm run erd` → `generate-erd.ts` 로 이어진다.
- 결정 기록 넷(0001~0004)은 첨부, 세션, xlsx, 업무 정의에 관한 것이라 이 이슈에 닿지 않는다. 여쭐 것 없음.

### 2026-12-24 17:40 before 7. 이슈 카테고리 확정

FIX. 이슈의 라벨과 같다.

### 2026-12-24 17:40 before 8. 과거 기록 확인

- `0298-mysql-auth.md`(Mac 의 같은 수정. 판정, 문구, 테스트 모양을 따름), `0319-gemini-mysql-into.md`(Windows gemini-mysql 의 첫 접속이 이 오류로 실패한 것을 봄. `agy` 가 기본 모델을 몰라 `gemini-4-neon-medium` 으로 바꿔 케이스를 돌림), `0306-block-mysql-file-write.md`(TC-01 은 이 변경과 무관하게 실패할 때가 있음). 찾은 낱말: mysql2, caching_sha2, PUBLIC_KEY.
- 바로잡음: 앞 항목의 "4e7edeea 로 시작하는 커밋"은 틀렸다. 커밋은 4e7edee23a50fca9fa0a10a6f5628dad1ea06c69 다(`git rev-parse HEAD`).

### 2026-12-24 17:41 before 9. 플랜 작성

1. `scripts/tests/windows-mysql-auth.test.mjs`: 임시 폴더에 세 템플릿을 설치하고 임시 MySQL 8.0 을 띄워, 접속마다 캐시를 비우고 서버·스키마 추출·ERD 생성을 돌린다. 확인: 고치기 전에 `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` 의 문구로 실패한다.
2. 세 템플릿에 `scripts/mysql-auth.ts`(Mac 과 같은 내용)를 더하고 접속하는 아홉 곳에서 쓴다. `mysql2` 하한, `tsconfig.json`, `.env.example`. 확인: 1번 테스트 통과, `md5sum` 이 Mac 의 것과 같음.
3. 틀린 말이 되는 네 곳(`src/index.ts`, README 둘, `connection.md`)을 고친다. 확인: Windows 로 만든 MySQL 프로젝트의 README 표에 이 설정이 있다.
4. 설정의 "실행과 검사". 확인: 둘 다 0.
5. CLI 로 새로 만든 세 앱에서 `schema.bat`·`erd.bat`·`start.bat` 이 부르는 명령과 `run-cases.mjs` 를 임시 MySQL 의 sakila 로 돌린다. 확인: 안내가 화면에 보이고, 케이스 결과가 예전 기록보다 나빠지지 않는다.
6. 독립 검토, PR. 끝나면 임시 MySQL 을 끄고 지운다.

### 2026-12-24 17:42 FIX 1. 버그 재현 대기

테스트로 재현하는 버그라 멈추지 않음. 이 PC(Windows 11)에서 임시 MySQL 8.0.46(`mysqld.exe` 서명 Oracle America, Inc., 유효)으로 고치기 전 코드에 `MYSQL_HOME=<푼 폴더> node --test scripts/tests/windows-mysql-auth.test.mjs`: 45개 가운데 0 통과, 45 실패, 0 건너뜀. 서버 출력 `MySQL 연결 실패: Server requested authentication using caching_sha2_password, which needs the server's RSA public key...`. "비밀번호가 틀리면" 테스트도 실패한 것은 비밀번호를 확인하기 전에 이 오류로 막히기 때문이다.
테스트는 "같은 컴퓨터"를 `127.0.0.1` 과 `.env.example` 의 기본값인 `localhost` 둘로 본다.

### 2026-12-24 17:43 FIX 2. 코드 수정

- 원인: Mac(#298)과 같다. `mysql2` 최신판이 TLS 없는 연결에서 공개키 받기를 기본으로 막는다.
- `templates/windows/{claude,codex,gemini}-mysql` 에 Mac 과 같은 `scripts/mysql-auth.ts` 를 더하고(`md5sum` 여섯 파일이 225dd74a712689f9a48c04a315205207 로 같음) 서버, 스키마 추출, ERD 생성 아홉 곳에서 쓴다. `mysql2` 는 `^3.27.0`. `tsconfig.json` 과 `.env.example` 도 Mac 과 같게 했다.
- 스크립트 둘은 접속에 실패하면 스택 대신 메시지로 끝난다(종료 코드는 1).
- 틀린 말이 되는 네 곳을 고침: `src/index.ts`(만든 프로젝트의 README 표에 Windows 도 이 설정을 넣음), README.md, README.ko.md, `2. database/MySQL/connection.md`.

### 2026-12-24 18:01 FIX 3. 테스트·검사 통과

모두 이 PC(Windows 11, Node v26.15.0)와 임시 MySQL 8.0.46 에서 돌렸다. "다른 주소"는 `127.0.0.2` 이고 실제로는 같은 컴퓨터의 주소다.
- `MYSQL_HOME=<푼 폴더> node --test scripts/tests/windows-mysql-auth.test.mjs`: 45 통과, 0 실패, 0 건너뜀(고치기 전 45 실패). `MYSQL_HOME` 이 없으면 묶음 전체를 건너뛴다.
- `scripts/check.sh` 0(첫 질문과 실행 권한은 Windows 라서 확인하지 못함). `scripts/check.sh templates` 0: windows 의 claude·codex·gemini-mysql.
- `node --test scripts/tests/mysql-file-write.test.mjs`: 39 통과, 0 실패, 0 건너뜀.
- CLI(`src/index.ts`, `scaffold-answers.mjs` 로 답함)로 세 앱을 새로 만들어 `npm install`: `mysql2` 3.27.0, README 표와 `.env.example` 에 `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` 이 있다. 네 파일(`server.ts`, `mysql-auth.ts`, `extract-schema.ts`, `generate-erd.ts`)이 템플릿과 같다.
- 세 앱에서 캐시를 비우고 `npm start`, `npm run erd`, `npm run schema` 를 `127.0.0.2` 로: 9건 모두 안내를 보이고 종료 코드 1. `npm run erd` 를 `127.0.0.1` 로, 또 `127.0.0.2` 와 `true` 로: 6건 모두 0, 엔티티 16개. 열다섯 번의 출력에 비밀번호 없음. `.bat` 을 직접 돌리지는 않았다(바꾸지 않았고 이 npm 명령을 부른다).
- `npm run schema` 를 `127.0.0.1` 로: 셋 다 접속해 테이블 16개를 만들었다. gemini 는 처음에 기본 모델 `gemini-3.8-flash-medium` 으로 돌려 추출 뒤 LLM 단계에서 실패했고(`agy` 가 모르는 모델), `gemini-4-neon-medium` 을 골라 다시 돌려 성공했다.
- `run-cases.mjs --db mysql`(sakila, 캐시를 비운 뒤 서버 시작): claude 26건 중 26 통과, gemini 26건 중 26 통과(모델을 `gemini-4-neon-medium` 으로 바꿈), codex 26건 중 24 통과, TC-01 과 TC-13 실패(둘 다 500건 반환).
- codex 의 두 케이스를 3번씩 더 돌림: TC-01 은 고친 뒤 3번, 고치기 전 `server.ts`(캐시를 채운 채) 3번 모두 실패해 이 변경 탓이 아니다(#306 기록과 같음). TC-13 은 고친 뒤 3번, 고치기 전 3번 모두 통과해, 첫 실행의 한 번만 실패했다. LLM 이 만든 LIMIT 이 달라진 것이고 접속 코드와는 상관없다.

### 2026-12-24 18:07 after 1. 테스트·검사와 검토

사용자: 이거 시연 가능해요?
검토가 도는 동안 물었다. 직접 창을 열어 claude-mysql 을 시연했다(임시 MySQL 8.0.46, 포트 3308, 캐시를 비운 뒤 시작). ① 고치기 전 `start.bat`: `127.0.0.1` 에서 공개키 오류로 끝남(재현 성공) ② 고친 뒤 `start.bat`: `127.0.0.2` 에서 안내를 보이고 끝남(막혀야 성공, 성공) ③ 고친 뒤 서버: `127.0.0.1` 에 접속하고 Chrome 채팅 화면의 질문 "R 등급 영화 중 상영시간이 긴 순서로 제목, 상영시간, 등급 보여줘"에 표 20행(성공). 출력에 비밀번호 없음. codex 와 gemini 는 시연하지 않았다.
단계가 끝나지 않음.

### 2026-12-24 18:08 after 1. 테스트·검사와 검토

사용자: 웹 브라우저 화면이 안나오는데요
시연한 Chrome 창이 떠 있었지만 사용자가 쓰는 창 뒤에 가려져 있었다. 창이 보이는지 확인하지 않고 "열어 두었다"고 알렸다. 창을 맨 앞으로 올리고 질문 "등급별 영화 수 알려줘"를 화면에서 다시 입력했다.
단계가 끝나지 않음.

### 2026-12-24 18:11 after 1. 테스트·검사와 검토

사용자: 아니 다시해보세 요
사용자: 잠깐 웹브라우저를 이상한 거 쓰지마세요 클롬 지금 띄운거 끄시고
처음부터 다시 시연하면서 임시 프로필로 따로 띄운 Chrome 을 화면 위에 고정했고, 사용자가 멈췄다. 그 Chrome 과 콘솔, 서버, 시연용 MySQL 을 껐다. 메모리에 적었다.
단계가 끝나지 않음.

### 2026-12-24 18:12 after 1. 테스트·검사와 검토

사용자: 제 계정으로 올라와 있는 크롬으로 띄워보세요
고친 claude-mysql 앱(임시 MySQL 8.0.46, 포트 3308)을 사용자가 평소 쓰는 Chrome 에 새 탭으로 열었다. Chrome 확장은 설치하지 않기로 해서 화면 입력은 사용자에게 부탁한다.
단계가 끝나지 않음.

### 2026-12-24 18:14 after 1. 테스트·검사와 검토

사용자: 거기에서 테스트하세요
시연용 앱 사본(저장소 밖)에 질문을 스스로 입력하는 페이지를 더해 사용자가 평소 쓰는 Chrome 의 새 탭에서 돌렸다. "등급별 영화 수 알려줘" 5행, "R 등급 영화 중 상영시간이 긴 순서로 제목, 상영시간, 등급 보여줘" 20행. 둘 다 성공.

검토: Claude Code 서브에이전트(Claude Opus 5.6, claude-opus-5-6), 약 4분 30초, 커밋 ac3d3ae246011ca28b77576fc01a4177d2ee4745. 지적 4개: 높음 0, 중간 0, 낮음 4.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | windows-mysql-auth.test.mjs:93 | 고정 포트 32990 을 다른 프로그램이 쓰면 서버의 `killPort` 가 그것을 강제로 끈다 | 적합, 반영 | 세 템플릿의 `killPort` 를 읽어 확인. Mac 테스트처럼 `PORT` 를 `0` 으로 바꿈 |
| Claude Code | 이 기록 FIX 2 | "`tsconfig.json` 과 `.env.example` 도 Mac 과 같게 했다"는 사실과 다르다 | 적합, 여기서 바로잡음 | Mac 과 같은 줄을 더한 것이다. `tsconfig.json` 은 Mac 에만 `scripts/history-db.ts` 가 있고, codex 의 `.env.example` 은 `CODEX_CLI_PATH` 설명이 다르다(`diff` 로 확인) |
| Claude Code | windows-mysql-auth.test.mjs:20 | 자동 허용하는 셋 가운데 `::1` 을 시험하지 않는다 | 적합, 반영 | `LOCAL_HOSTS` 와 `--bind-address` 에 `::1` 을 더함. 저장소 밖 사본에서 템플릿의 `::1` 을 빼면 54개 가운데 `::1` 테스트 9개만 실패 |
| Claude Code | windows-mysql-auth.test.mjs:37 | `initializeData` 가 두 가지 일을 하고 이름에 하나만 드러난다 | 적합, 반영 | 계정과 테이블을 쓰는 `writeAccountsAndTable` 로 나눔 |

반영 뒤: `windows-mysql-auth.test.mjs` 54 통과, 0 실패, 0 건너뜀. `scripts/check.sh` 0, `scripts/check.sh templates` 0. 템플릿은 검토 뒤에 바뀌지 않아 `run-cases.mjs` 는 다시 돌리지 않았다.
이름을 바꾸거나 지운 파일·함수는 없다. 내놓는 것 `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` 은 세 템플릿의 접속하는 아홉 곳과 `.env.example` 에 있다. 결정 기록은 더하지 않았다.
뒤에 바뀐 것의 확인을 맡긴다. 단계가 끝나지 않음.

### 2026-12-24 18:16 after 2. 커밋 · 푸시 · PR

사용자: 네 pr 올리세요
뒤에 바뀐 것의 확인이 끝나기 전에 사용자의 요청으로 PR https://github.com/timonPark/database-chat/pull/341 을 만듦. 라벨 `risk:medium`. 시연용 서버와 MySQL 은 껐다(포트 3308, 32995 에서 듣는 것이 없음).

### 2026-12-24 18:16 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인: Claude Code 서브에이전트(Claude Opus 5.6, claude-opus-5-6), 커밋 da40ba2f5f61df3a89cbadd9a69a5acbea698599. 지적 없음. PR 을 만든 뒤에 결과를 받았다. 서브에이전트가 다시 돌린 결과: `windows-mysql-auth.test.mjs` 54 통과, 0 실패, 0 건너뜀, `scripts/check.sh` 0, `scripts/check.sh templates` 0.
참고로 받은 것: 앞 항목의 "이름을 바꾸거나 지운 파일·함수는 없다"는 main 에 있던 것을 두고 한 말이다. 이 브랜치에서 새로 쓴 `initializeData` 는 검토 뒤에 없어졌다.

### 2026-12-24 18:16 after 3. PR 확인

PR #341 을 알리고 멈춤. CI(`check`) 통과(커밋 da40ba2f5f61df3a89cbadd9a69a5acbea698599), `MERGEABLE`. 함께 알린 것: 실제 다른 컴퓨터의 MySQL 은 확인하지 못함, Gemini 템플릿의 기본 모델을 `agy` 가 모름(이슈로 만들기를 추천), codex TC-01 은 고치기 전에도 실패.

### 2026-12-24 18:18 after 3. PR 확인

사용자: 네 머지하세요
PR #341 의 머지를 승인함.

### 2026-12-24 18:19 after 4. 추가 작업 또는 머지

마지막 커밋 ef4fa5f99cc4a55690556629719e3652b66b9621 의 CI(`check`)가 통과했고 `MERGEABLE` 이었다. `gh pr merge 341 --squash` 로 머지했다. `MERGED`, f8cc86811cc290cf154691b63ab1c1f2e8a02a22. 임시 MySQL(압축 파일, 푼 폴더, 데이터)과 시연용 앱을 지웠다. `mysqld` 와 3307, 3308, 3309, 32990~32999 포트에서 듣는 것이 남지 않았다.

### 2026-12-24 18:20 after 5. 회고

겪은 일:
- 임시 MySQL 8.0 을 기다리며 멈춤: 올리지 않음, 사용자만 정할 수 있는 것이었다(받는 방법을 사용자가 허락해 풀렸다). 다시 생길 근거가 없다
- PR 확인 대기로 멈춤: 올리지 않음, 정해진 멈춤
- 사용자: 그래서 저에게 말하고 싶은게 뭐에요?: 올리지 않음, 내 실수. CLAUDE-snippet.md 의 "멈출 때의 메시지는 첫 한두 줄에"가 있다. 실수 문제집 항목 41
- 사용자: 이거 시연 가능해요?: 올리지 않음, 열린 이슈 #339 와 같은 뿌리(시연은 에이전트가 직접 한다)
- 사용자: 웹 브라우저 화면이 안나오는데요 / 아니 다시해보세 요: 실수 문제집 항목 42
- 사용자: 웹브라우저를 이상한 거 쓰지마세요 / 제 계정으로 올라와 있는 크롬으로 띄워보세요: 올리지 않음, 열린 이슈 #339 와 같은 뿌리. 실수 문제집 항목 43
- 사용자: 거기에서 테스트하세요: 올리지 않음, 열린 이슈 #339 가 다룬다. 실수 문제집 항목 44
- 반영하지 않은 검토 지적: 없음
- 검토가 잡은 틀린 문장(FIX 2 의 "Mac 과 같게 했다"): 이 이슈에서 고침, 실수 문제집 항목 45
- 검토가 잡은 테스트의 고정 포트, 빠진 `::1`, 두 가지 일을 하는 함수: 이 이슈에서 고침
- 커밋 해시를 확인하지 않고 적음(before 6 의 "4e7edeea"): 이 이슈에서 고침, 실수 문제집 항목 46
- 고쳐 다시 돌린 명령(`unzip` 이 없음, `/c/...` 경로로 만든 파일 URL, 메모에 적힌 Gemini 기본 모델 문제를 실행 도구에 넣지 않음): 실수 문제집 항목 47
- before 6 의 둘째 항목과 before 7 을 한 호출에서 적음: 실수 문제집 항목 48
- Gemini 템플릿의 기본 모델을 `agy` 가 모름, codex TC-01: PR 확인에서 알림

실수 문제집에서 찾은 낱말: 길게·부탁만(같은 실수 없음), 브라우저·시연(17, 28, 33, 35), 보이는지·가려(같은 실수 없음. 확인하지 않고 말한 것은 19, 22, 25, 31, 34), 넓게(36), 해시·식별자(같은 실수 없음), 일회용(21, 24, 29, 30, 39), 몰아(11, 13, 15, 18, 27, 37).

제안: 없음

올리지 않는 것:
- 시연에 쓸 브라우저(사용자가 평소 쓰는 Chrome)와 창이 보이는지 확인하는 것: 문서에 없고 사용자가 말로 바로잡았지만, 시연 기준을 적는 열린 이슈 #339 가 같은 한 줄을 고친다. 따로 제안하지 않고, #339 에 이 두 가지를 함께 넣을지 끝났음을 알릴 때 여쭌다
- 나머지 실수: 이미 규칙이 있는데 따르지 않은 내 실수

### 2026-12-24 18:20 after 5. 회고

바로잡음: 앞 항목은 문제집 검색의 결과를 읽기 전에 적어 두 곳이 틀렸다. "길게"는 항목 4, "해시"는 항목 16 에 비슷한 실수가 있다. 이 일도 실수 문제집 항목 46 에 함께 적는다.

### 2026-12-24 18:20 after 6. 최종 기록

결과: 새로 만든 Windows MySQL 프로젝트(claude, codex, gemini)의 서버, 스키마 추출, ERD 생성이 같은 컴퓨터의 MySQL 8 에 설정 없이 접속한다. 다른 주소는 `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` 일 때만 접속하고, 막히면 이유와 더할 한 줄을 알린다. 테스트 `scripts/tests/windows-mysql-auth.test.mjs`(54개)를 더했다. 확인은 모두 Windows 11 에서 했다.
확인하지 못함: 실제 다른 컴퓨터의 MySQL(`127.0.0.2` 로 대신함).
