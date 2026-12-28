# #378 Windows MSSQL 앱이 DB_HOST 에 IP 주소를 적으면 Node.js 26 에서 접속하지 못하는 문제 고치기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/378 |
| 브랜치 | issue/378-mssql-ip-host |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-28 09:22 |
| 완료 시간 | 2026-12-28 10:57 |
| PR | https://github.com/timonPark/database-chat/pull/391 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-28 09:44 | 진짜 MSSQL 에서 run-cases.mjs 를 돌릴 접속 비밀번호를 여쭘 | 2026-12-28 09:54 |
| 2026-12-28 10:16 | PR 확인을 기다림 | 2026-12-28 10:54 |

## 이력

### 2026-12-28 09:44 before 1. 이슈 식별자 받기

#378. `.claude/issue-briefs/issue-378.md` 로 넘겨받았다.

### 2026-12-28 09:44 before 2. 이슈 읽기

라벨 `FIX`, `platform:windows`, 상태 OPEN, 댓글 없음. 에픽 #376. 넘겨받은 글에 따르면 막는 이슈 #245 는 닫혔다.

### 2026-12-28 09:44 before 3. 브랜치 생성

`origin/main`(9c6c11f)에서 `issue/378-mssql-ip-host` 와 worktree 를 만들었다.

### 2026-12-28 09:44 before 4. worktree 로 들어가기

`npm ci` 와 옛 기록 복사를 마쳤다. `git status --short` 에 나온 것이 없다.

### 2026-12-28 09:44 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. 처음에 이슈 주소를 저장소 이름이 다른 주소로 적어, 커밋하기 전에 지우고 다시 만들었다. GitHub 프로젝트는 설정이 `없음` 이라 건너뛴다.

### 2026-12-28 09:44 before 6. 브레인스토밍

- 되짚기: Windows MSSQL 앱 셋은 `mssql` `^11.0.0` 을 쓰고, 그것이 가져오는 `tedious` 18.6.2 는 TLS 를 시작할 때 `DB_HOST` 를 그대로 서버 이름으로 넘긴다. Node.js 26 은 IP 를 거절한다. 접속하는 곳은 앱마다 셋(`server.ts`, `scripts/extract-schema.ts`, `scripts/generate-erd.ts`)이다. 화면은 바뀌지 않는다.
- 구현 방법: 템플릿 셋의 `mssql` 을 `^12.8.9` 로 올린다. 새로 설치하면 `tedious` 20.6.0 이 들어오고, 그 `message-io.js` 는 IP 면 서버 이름을 비운다. 버린 대안: 접속 설정의 `serverName`. 빈 글자는 무시되어 IP 로 되돌아가므로 가짜 이름을 넣어야 하고, 아홉 곳을 고쳐야 한다.
- 메이저 버전이 바뀌는 것: 릴리스 노트에서 `mssql` 12.0.0 은 설정 객체를 복사하지 않음, `tedious` 19.0.0 은 Node.js 18.17 이상, 20.0.0 은 Node.js 22 이상. 앱은 넘긴 설정 객체를 다시 고치지 않고 `engines` 가 22.13 이상이라 걸리지 않는다.
- 만들 것: 템플릿 셋의 `package.json`, 진짜 `mssql` 을 흉내 MSSQL 서버에 붙이는 테스트.
- 만들지 않을 것: Mac 템플릿(이슈의 범위 밖). `src/index.ts` 의 `DB_DRIVER_DEPS` 도 `^11.0.0` 이지만 템플릿이 없는 조합의 `package.json` 을 만드는 데만 쓰고, 그 `package.json` 은 두 OS 가 함께 쓴다. 고치지 않는다.
- 완료 기준: 이슈의 다섯 가지 그대로.
- 확인 수단: 앞의 네 기준은 새 테스트와 `npm install --engine-strict`. `run-cases.mjs` 는 진짜 DB 가 필요하고, 접속 값을 `.env` 에서 찾지 못해 사용자에게 여쭌다.
- 카테고리: `FIX`. 되던 설정이 오류로 막히는 문제다.

### 2026-12-28 09:44 before 7. 이슈 카테고리 확정

`FIX`. 라벨과 같다.

### 2026-12-28 09:44 before 8. 과거 기록 확인

0317-windows-select-into.md, 0245-win-history-defs.md: 둘 다 같은 오류를 만나 `localhost` 의 중계로 접속했다고 적혀 있다. 원인은 고치지 않았다.

### 2026-12-28 09:44 before 9. 플랜 작성

1. 흉내 MSSQL 서버에 붙는 테스트를 만들어 고치기 전에 실패하는 것을 본다.
2. 템플릿 셋의 `mssql` 을 올리고 같은 테스트를 Node.js 26 과 22.13.0 에서 돌린다.
3. `scripts/check.sh`, `scripts/check.sh templates`.
4. 새로 만든 앱을 진짜 DB 의 IP 로 붙여 `npm run schema`, `npm start`, `run-cases.mjs` 를 돌린다.

### 2026-12-28 09:44 FIX 1. 버그 재현 대기

테스트로 재현되는 버그라 멈추지 않았다. `scripts/tests/windows-mssql-host.test.mjs`: 템플릿의 `package.json` 대로 설치한 앱을 흉내 MSSQL 서버(TLS 악수, 로그인, 조회 답)에 붙여 스키마 추출, ERD 생성, 서버의 `/db-query` 를 돌린다.

고치기 전(Node.js 26.15.0): 앱 셋 모두 `127.0.0.1` 은 실패, `localhost` 는 통과.
`Failed to connect to 127.0.0.1:50811 - The property 'options.servername' Setting the TLS ServerName to an IP address is not permitted.. Received '127.0.0.1'`

테스트를 만들며 고친 것: 자식의 표준 입력을 닫지 않아 첫 실행이 600초 동안 멈췄다. 띄운 프로세스 5개를 끄고 임시 폴더를 지웠다. 둘째 실행에서는 흉내 서버의 답에 DONEINPROC 가 없어 `localhost` 도 실패했다.
저장소 밖 폴더에서 `.env` 를 찾으려던 명령은 권한 검사가 막았고, 다시 하지 않았다.

### 2026-12-28 09:44 FIX 2. 코드 수정

`templates/windows/` 의 `claude-mssql`, `codex-mssql`, `gemini-mssql` 의 `package.json` 에서 `mssql` 을 `^11.0.0` 에서 `^12.8.9` 로 올렸다. 코드는 바꾸지 않았다.

### 2026-12-28 09:44 FIX 3. 테스트·검사 통과

- `node --test scripts/tests/windows-mssql-host.test.mjs`: Node.js 26.15.0 에서 9건 통과, 22.13.0 에서 9건 통과. 건너뜀 0. (9건 = 앱 3개와 앱마다 주소 2개)
- `npm install --engine-strict` (Node.js 22.13.0): 앱 셋 모두 설치됨. `mssql` 12.8.9, `tedious` 20.6.0(node >=22), `@azure/identity` 4.14.1(node >=22.0.0).
- `scripts/check.sh` 통과(Windows 라 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 앱 셋 통과.
- 남은 것: 진짜 DB 에서 `run-cases.mjs`. 단계가 끝나지 않음.

### 2026-12-28 09:58 FIX 3. 테스트·검사 통과

사용자의 답을 받은 뒤 시험 DB 에 접속했고, 조회만 했다. 접속 값을 먼저 다 찾아보지 않고 여쭌 것을 사용자가 지적했다.

진짜 DB(MSSQL `<시험 DB 의 IP>:<포트>`, `AdventureWorksLT2022`), Node.js 26.15.0. 앱은 고친 템플릿을 `scripts/compose-template.mjs` 로 만들었다. `DB_HOST` 는 IP.

- `scripts/extract-schema.ts`: 앱 셋 모두 테이블 12개, 출력이 서로 같다. `scripts/generate-erd.ts`: 셋 모두 엔티티 12개, 관계 11개.
- `npm run schema`: claude-mssql 에서 진짜 LLM 으로 끝까지 됨(`tables/` 12개, `index.md`, `table-mapping.md`). codex, gemini 는 이 결과를 복사해 썼고 `npm run schema` 전체는 돌리지 않았다.
- `run-cases.mjs --skip-chat`: 고친 앱 셋 각각 16건 통과. 비교한 고치기 전 앱(`mssql` 11.0.3, `localhost` 중계) 셋도 각각 16건 통과.
- 테이블 12개를 `SELECT TOP 100 *` 로 조회한 874행의 JSON 이 고치기 전과 앱 셋 모두 같다.
- 자연어 `TC-01` 한 번씩: claude, codex 통과. gemini 는 기본 모델 `gemini-3.8-flash-medium` 을 CLI 가 모른다며 실패했다. #377 이 다루는 문제다.

### 2026-12-28 09:58 FIX 3. 테스트·검사 통과

gemini-mssql 을 시험용 앱의 `.env` 에서만 `GEMINI_MODEL=gemini-4-carbon-low` 로 바꿔 `TC-01` 을 다시 보냈다: 통과.

### 2026-12-28 10:06 FIX 3. 테스트·검사 통과

사용자: "이거 시연 가능한가요?" 독립 검토가 도는 동안 이 PC 의 화면에 시연했다(진짜 MSSQL, `DB_HOST=<시험 DB 의 IP>`, Node.js 26.15.0).

- 고치기 전 claude-mssql 의 `start.bat`: `MSSQL 연결 실패: ... Setting the TLS ServerName to an IP address is not permitted.. Received '<시험 DB 의 IP>'` 로 끝남.
- 고친 claude-mssql 의 `start.bat`: `MSSQL 연결 완료: <시험 DB 의 IP>:<포트>/AdventureWorksLT2022`. 평소 쓰는 Chrome 의 새 창에서 "가격이 비싼 제품 5개 보여줘"를 자동 입력해 5건이 나왔다.
- 막힌 것: 이 셸의 `NoDefaultCurrentDirectoryInExePath` 때문에 `cmd` 가 배치 파일을 찾지 못해 첫 시도는 창이 뜨지 않았다. 창 배치 스크립트에서 `$h` 와 `$H` 가 같은 변수라 두 번 잘못 놓았다.
- 시연 창 셋과 서버를 닫았다.

### 2026-12-28 10:13 after 1. 테스트·검사와 검토

**검토.** Claude Code 서브에이전트(claude-opus-5-6), 10분 25초. 높음 0, 중간 1, 낮음 2.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | 이 기록의 FIX 3 | 공개 저장소의 기록에 시험 DB 의 접속 정보를 적었다 | 적합, 반영 | `gh repo view` 가 PUBLIC. 접속 정보를 기록에서 빼고, 푸시하지 않은 첫 커밋을 새로 써 커밋에도 남기지 않았다. 앞 이력을 고친 것은 이것 때문이다 |
| Claude Code | `scripts/tests/windows-mssql-host.test.mjs` 의 `startFakeMssql` | 본문이 20줄을 넘는다 | 적합, 반영 | 한 접속의 TLS 를 `openTls` 로 나눴다 |
| Claude Code | `templates/windows/*-mssql/package.json` | 이미 만든 앱은 고쳐지지 않는다는 것이 드러나지 않는다 | 적합, 반영 | PR 에 적는다. `mssql` 11.0.3 을 설치한 codex-mssql 에서 `npm install mssql@12` 를 돌리니 `mssql` `^12.8.9`, `tedious` 20.6.0 하나만 남았다 |

**반영 뒤 다시 돌린 것.**

- `node --test scripts/tests/windows-mssql-host.test.mjs`: Node.js 26.15.0 과 22.13.0 에서 각각 9건 통과, 건너뜀 0.
- 고친 테스트가 실패할 수 있는지: 템플릿 셋의 `mssql` 을 `^11.0.0` 으로 잠시 되돌리니 IP 3건 실패, `localhost` 3건 통과. 되돌린 뒤 `cmp` 로 같음을 확인했다.
- `scripts/check.sh` 통과, `scripts/check.sh templates` 앱 셋 통과.

실수: 시험 폴더로 옮기는 명령이 실패했는데 뒤의 `npm install mssql@12` 가 worktree 루트에서 돌아 `package.json` 과 lock 파일이 바뀌었다. 두 파일을 커밋된 상태로 되돌리고 `npm ci` 를 다시 돌렸다.

### 2026-12-28 10:15 after 1. 테스트·검사와 검토

**뒤에 바뀐 것의 확인.** 새 서브에이전트(claude-opus-5-6)가 첫 검토 뒤의 차이를 봤다. 중간 1, 낮음 1. 코드와 테스트에는 지적이 없고, 접속 테스트를 한 번 돌려 9건 통과했다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | 이 기록의 FIX 3 과 검토 표 | 시험 DB 의 접속 정보를 짐작하게 하는 말이 남았다 | 적합, 반영 | 그 말을 빼고 푸시하지 않은 커밋을 다시 썼다 |
| Claude Code | 이 기록의 before 6 | 접속 값을 찾아본 범위를 실제보다 넓게 적었다 | 적합, 반영 | 찾아본 곳(`.env`)만 적었다 |

바뀐 것이 기록의 표현뿐이라 한 번 더 확인을 맡기지 않았다.

### 2026-12-28 10:16 after 2. 커밋 · 푸시 · PR

푸시하고 PR 을 만들었다: https://github.com/timonPark/database-chat/pull/391 (`risk:low`). 시험용 앱과 접속 값이 든 `.env` 를 지웠다.

### 2026-12-28 10:25 after 3. PR 확인

사용자: "저에게 시 연보여주었나요?", "시연 다 안보여준거?죠". claude-mssql 만 화면에 보였고 codex-mssql, gemini-mssql 은 보이지 않았다. 앱 셋을 하나씩 다시 시연한다. 단계가 끝나지 않음.

### 2026-12-28 10:30 after 3. PR 확인

앱 셋을 하나씩 이 PC 화면에 시연했다(진짜 MSSQL 의 IP, Node.js 26.15.0). 앱마다 왼쪽에 고치기 전 `start.bat`(접속 실패), 오른쪽 Chrome 새 창에 고친 앱. "가격이 비싼 제품 5개 보여줘"를 자동 입력해 claude, codex, gemini 모두 5건이 나왔다. gemini 는 시연용 앱의 모델만 `gemini-4-carbon-low` 로 바꿨다. 창이 앞에 보이는 것을 캡처로 확인했고, 30초쯤 둔 뒤 창과 서버를 닫았다.

### 2026-12-28 10:54 after 4. 추가 작업 또는 머지

사용자: "네 머지해 주세요". PR #391 의 머지 승인을 받았다. 리뷰와 댓글은 없다.

### 2026-12-28 10:57 after 5. 회고

겪은 일:
- 중단: 접속 비밀번호를 여쭘. 사용자 "그럼 본인 레포에도 있겠죠 찾아는 봤어요": 올리지 않음, 내 실수. 실수 문제집 139
- 중단: PR 확인: 올리지 않음, 정해진 멈춤
- 저장소 밖 폴더에서 `.env` 를 찾으려다 막힘: 올리지 않음, 이미 막는다(CLAUDE.md "소통"). 실수 문제집 140
- 사용자 "저에게 시 연보여주었나요?", "시연은 다 끝났죠?", "진짜 다 닫았어요?", "제미나이 클로드 화면 본인이 띄운거 아니에?요": 올리지 않음, 이미 막는다(#389 가 띄우기 전에 알리고 닫은 뒤 알리게 했다. 첫 시연 때는 없던 규칙이다)
- 사용자 "시연 다 안보여준거?죠": 제안 1, 실수 문제집 141
- 이름만 적은 `.bat` 이 불리지 않아 첫 시연 창이 뜨지 않음: 제안 2, 실수 문제집 142
- 표준 입력을 닫지 않아 시험이 600초 멈춤, 흉내 서버의 답에 빠진 토큰, `$h` 와 `$H` 가 같은 변수: 올리지 않음, 내 실수. 실수 문제집 142
- 공개 저장소의 기록에 시험 DB 의 접속 정보를 적음: 이 이슈에서 고침(푸시 전). 실수 문제집 143
- 폴더로 옮기지 못했는데 다음 명령이 worktree 루트에서 돎: 이 이슈에서 고침. 실수 문제집 144
- 검토자에게 내용 없는 메시지를 보냄: 올리지 않음, 내 실수. 실수 문제집 145
- before 1 부터 FIX 2 까지의 기록을 몰아서 적음: 올리지 않음, 내 실수. 실수 문제집 146
- 이슈 주소를 다른 저장소 이름으로 적음: 이 이슈에서 고침(커밋 전)
- Mac MSSQL 앱의 같은 버전, 이미 만든 앱은 고쳐지지 않음: PR 확인에서 알림

제안:
1. 안내 문서: 같은 고침이 여러 앱에 들어갔을 때 몇 개를 시연하는지 정한다
   - 겪은 일: MSSQL 앱 셋을 고치고 claude 만 시연해, 사용자의 말을 듣고 셋을 다시 시연했다 (after 3)
   - 고칠 곳: `CLAUDE.md` "소통"의 시연 줄에 "같은 고침이 여러 앱에 들어갔으면 provider 마다 앱 하나씩(DB 는 하나면 된다) 시연하고, 보이지 않는 앱이 있으면 띄우기 전의 알림과 PR 확인에 적는다."
   - 이미 막는가: 아니다. 몇 개를 보일지 정한 곳이 없다. #372 는 같은 지적을 그때 겪은 일이 없어 부적합으로 판정했다
   - 환경 탓인가: 그렇다. 문서대로 해도 하나만 시연할 수 있다
   - 되풀이되는가: 사용자가 바로잡음
   - 적절: 반박을 버팀. 시연이 최대 3배가 되지만 이번에 셋을 보이는 데 약 5분이었다. DB 까지 곱해지지 않게 문구를 줄였다
2. 도구: 에이전트의 셸에서 `.bat` 을 부르는 방법을 적는다
   - 겪은 일: `start.bat` 을 이름만 적어 불러 첫 시연 창이 뜨지 않았다 (FIX 3)
   - 고칠 곳: `docs/windows-platform-spec.md` 12절 "검증 방법"에 "에이전트의 셸에는 `NoDefaultCurrentDirectoryInExePath` 가 있어 `cmd` 가 이름만 적은 `.bat` 을 찾지 못한다. `.\start.bat` 이나 전체 경로로 부른다."
   - 이미 막는가: 아니다. 문서에 없다
   - 환경 탓인가: 그렇다. 사용자의 터미널에서는 되고 에이전트의 셸에서만 안 된다
   - 되풀이되는가: 그렇다. 실수 문제집 39, 130
   - 적절: 반박을 버팀. 반박한 쪽이 직접 돌려, 변수가 있으면 이름만은 실패하고 `.\` 는 되는 것을 확인했다. 비용은 한 줄이다

올리지 않는 것: 목록에 적은 이유로 충분하다.

### 2026-12-28 10:57 after 6. 최종 기록

결과: 새로 만든 Windows MSSQL 앱 셋(Claude, Gemini, Codex)은 `DB_HOST` 에 IP 주소를 적어도 Node.js 26 에서 스키마 추출, ERD 생성, 서버 시작, 조회를 한다. 이름일 때와 Node.js 22.13.0 에서도 된다. Windows 11 에서 확인했다. PR #391 을 머지했다(651f50fa3cd53c16c2991bd415f7d5887f07420f).

머지하기 전에 `origin/main`(#377 포함)과 합친 상태에서 접속 테스트를 돌려 9건 통과했다. 시험용 앱과 접속 값을 지웠다.
