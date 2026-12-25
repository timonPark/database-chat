# #76 [Windows] 문서 업데이트 — README · 요구사항 · 알려진 제약

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/76 |
| 브랜치 | issue/76-windows-docs |
| 이슈 카테고리 | DOCS |
| 시작 시간 | 2026-12-25 14:17 |
| 완료 시간 | 2026-12-25 19:35 |
| PR | https://github.com/timonPark/database-chat/pull/353 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-25 14:21 | 브레인스토밍 질문의 답 대기 (지원 Windows 버전, install.bat 의 Node 문구) | 2026-12-25 17:36 |
| 2026-12-25 18:07 | PR 확인 대기 | 2026-12-25 19:31 |

## 이력

### 2026-12-25 14:18 before 5. 이슈 기록 생성 · 진행 표시

1~4 단계: 76번. OPEN, 라벨 `documentation`, `platform:windows`, 막는 이슈 없음, 댓글 없음, 부모는 에픽 #2. `.claude/issue-briefs/issue-76.md` 를 먼저 읽었다. `origin/main`(18ae6d5)에서 브랜치와 worktree 를 만들었다. 원래 폴더는 `C:/Project/database-chat`(main). 준비 명령이 성공했고 작업 폴더가 깨끗했다. Windows 11, Node v26.15.0. 먼저 한 작업은 없다(`git worktree list`, `git branch -a`, `origin/main` 의 `work_history/`).
기록을 처음 만들 때 이슈 주소의 저장소 이름을 틀리게 넣어(`create-database-chat`) 바로 지우고 `gh repo view` 의 주소로 다시 만들었다.
GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛰었다.

### 2026-12-25 14:21 before 6. 브레인스토밍

- 되짚기: Windows 사용자가 README 만 보고 앱을 만들고 띄울 수 있어야 한다. 지금 README 의 명령은 bash 기준이고, `WINDOWS_SETUP` 은 저장소를 `npm link` 하는 데서 끝나며, 만들어진 앱의 README 14개는 Mac 과 같은 글이다.
- 이슈와 어긋남: `TODO.md`, `ROADMAP.md` 는 저장소에 없다. "WSL 권장"은 맞지 않는다(Windows 템플릿은 Windows 에서 바로 돈다. WSL 2 는 Docker Desktop 이 쓴다). "느린 이미지"는 근거가 없다: Docker 문서가 느리다고 하는 것은 Windows 폴더를 컨테이너에 붙일 때이고, `docker/*/docker-compose.yml` 5개는 모두 이름 붙인 볼륨을 쓴다. 둘 다 적지 않는다.
- 이 PC 에서 돌려 확인한 것(2026-12-25, Windows 11 26H2, 기본 Node v26.15.0. 다른 Node 는 nodejs.org 의 zip 을 임시 폴더에 풀어 씀. 진짜 DB 는 조회만):
  - Node 18.20.8: `claude-mongodb` 앱은 설치는 되지만 서버가 뜨다가 `webidl-conversions` 의 TypeError 로 죽는다(`mongodb` 7 의 요구가 `>=20.19.0`). `claude-postgresql` 앱은 뜨고 조회된다.
  - Node 20.19.0: 두 앱 모두 뜨고 `/db-query` 가 200 이다.
  - PowerShell 정책 Restricted(설정하지 않았을 때 이 PC 의 상태. 시험은 새 프로세스에 정책을 주어 함): `npm`, `npx`, `codex`(npm 설치)는 막히고 `npm.cmd`, `codex.cmd`, `claude.exe`, `cmd /c npm` 은 된다. 정책을 바꾸지 않고도 앱을 띄울 수 있다.
  - 서버는 `index.md` 와 매핑 파일을 시작할 때만 읽는다(`server.ts`). 그래서 스키마를 먼저 만들고 서버를 띄우는 순서로 적는다.
  - npm 에 `create-database-chat` 은 아직 없다(`npm view` 404).
- 다른 곳의 같은 문제: `install.bat` 15개가 "Node.js 18 이상을 설치하세요"라고 알린다. `scripts/generate-schema.ts` 15개의 하한 검사도 18 이다.
- 여쭐 것: 지원 Windows 버전을 어떻게 적을지, `install.bat` 의 Node 문구를 함께 고칠지.

단계가 끝나지 않음.

### 2026-12-25 17:36 before 6. 브레인스토밍

- 정한 것: 문서에 "Windows 11 지원, Windows 10 은 확인하지 않음"으로 적는다. `install.bat` 15개의 Node 안내를 "20.19 이상"으로 고친다. 두 질문에 사용자가 따로 고른 답은 없었고, 일을 진행하라는 말에 내가 추천대로 정했다. PR 확인에서 그렇게 알린다.
- 만들 것: README 두 벌의 Windows 절, `WINDOWS_SETUP` 두 벌 고치기, Windows 앱에 들어가는 README(따로 만드는 함수), `install.bat` 의 Node 문구.
- 만들지 않을 것: Mac 앱의 README 변경, seed·자동 설정·CLI 경로 통일(#70, #71, #213), `TODO.md`·`ROADMAP.md`(저장소에 없음).
- 완료 기준: 고친 문서의 명령을 그대로 따라 PowerShell 과 `.bat` 으로 새 앱을 만들고 띄운다. Mac 앱의 README 는 전과 바이트까지 같다.
- 카테고리: DOCS
- 사용자: "아니 지금 별도의 화면이 열렸다는건 이슈 작업 중일텐데 아니에?요"
- 사용자: "아니 일을 좀 똑바로 하자고 뭐하는거야?"
- 사용자: "조사만 하는 거야? 뭐하는 거냐고?"
- 사용자: "일 똑바로 안해 애매하게 하지 말라닌깐"

### 2026-12-25 17:37 before 7. 카테고리 확정

`DOCS`. 결과물이 문서와 만들어진 앱의 README 이다. 이슈에 라벨 `DOCS` 를 붙였다. 앱의 README 를 만드는 코드와 `install.bat` 문구도 바뀌지만 앱의 동작은 바뀌지 않는다.

### 2026-12-25 17:37 before 8. 과거 기록 확인

- `0072-windows-cli-lookup.md`: CLI 를 찾는 순서와 설치 명령. 같은 말을 쓴다.
- `0073-line-endings.md`: `.bat` 은 CRLF. `install.bat` 을 고친 뒤 줄 끝을 확인한다.
- `DOCS` 로 끝난 기록은 `work_history/` 에 없다(`grep -lE "이슈 카테고리.*DOCS"` 결과 없음).

### 2026-12-25 17:37 before 9. 플랜 작성

1. Mac 앱의 README 를 고치기 전 코드로 만들어 둔다. → 끝난 뒤 바이트로 비교.
2. Windows 앱의 README 시험을 먼저 쓰고 실패를 본 뒤 `src/windows-readme.ts` 를 만든다. 낡은 `templates/windows/claude-mongodb/README.md` 는 지우고 같은 함수로 만든다. → `node --test`
3. `install.bat` 15개의 Node 문구. → `windows-bat.test.mjs`, CRLF
4. `README` 두 벌, `WINDOWS_SETUP` 두 벌. → `gemini-install.test.mjs`, 문서의 명령을 그대로 따라 하기(PowerShell, `.bat`)
5. `scripts/check.sh`, `scripts/check.sh templates`, 독립 검토.

### 2026-12-25 17:42 DOCS 1. 문서 작성

- `README` 두 벌에 "Windows 에서 시작하기" 절, `WINDOWS_SETUP` 두 벌은 지금 동작에 맞게 다시 씀(`npm.cmd`, CLI 설치 명령, 찾는 순서, `.bat`, 문제 해결).
- Windows 앱의 README 는 새 `src/windows-readme.ts` 가 만든다. Mac 의 `buildReadme()` 는 고치지 않았다. 낡은 `templates/windows/claude-mongodb/README.md` 는 지워 15개 조합이 같은 README 를 받는다.
- `install.bat` 15개의 Node 안내를 20.19 이상으로 고쳤다.
- 시험을 먼저 써서 17개 실패를 본 뒤 만들었다. `windows-readme`+`line-endings` 20, `gemini-install` 21, `windows-bat` 105 통과, 건너뜀 0.
- Mac 앱: 조합 15 × 방식 3 = 45개를 고치기 전후로 만들어 비교, 1067 파일이 같다(시험 폴더 이름만 맞춤).
- 다시 돌린 명령: 첫 Mac 비교는 시험 폴더 이름이 달라 모두 다르다고 나왔다. 이름을 맞춰 다시 비교했다.

### 2026-12-25 17:52 DOCS 1. 문서 작성

README 를 그대로 따라 해 보고 고친 것: `npm.cmd run schema`(와 `schema.bat`)는 AI 모델과 업데이트 범위를 차례로 묻는데 문서에 없었다. 첫 시험은 모델 질문에서, 둘째 시험은 범위 질문에서 멈춰 있었다. 첫 질문을 보고 그것만 적어 한 번 더 돌렸다. 그 뒤 `generate-schema.ts` 15개와 `generate-erd.ts` 15개에서 질문을 모두 찾아(Enter 로 넘어가는 질문은 이 둘뿐, ERD 는 없음) README 두 벌, `WINDOWS_SETUP` 두 벌, 앱 README 에 적었다.
`npm.cmd link`, `create-database-chat.cmd`, `npm.cmd uninstall -g` 는 npm prefix 를 임시 폴더로 두고 Restricted 에서 확인했다(등록·해제 성공, 명령은 시작 화면까지. 파이프 입력이라 질문 전에 EBADF 로 끝남).

### 2026-12-25 17:58 after 1. 테스트·검사와 검토

- `scripts/check.sh` 통과(Windows 라 시작 화면의 이름만), `scripts/check.sh templates` 15개 타입 검사 통과. 시험: `windows-readme`+`line-endings` 20, `gemini-install` 21, `windows-bat` 105 통과, 건너뜀 0.
- 고친 README 를 그대로 따라 함(2026-12-25, Windows 11, Node v26.15.0, PowerShell 정책 Restricted 인 새 창을 ConPTY 로 띄워 키 입력). 다르게 한 것: GitHub 에 아직 없는 변경이라 `git clone` 대신 작업 폴더의 파일을 복사했고, `notepad` 대신 스크립트로 `.env` 를 채웠다. CLI 설치와 로그인은 이미 돼 있어 다시 하지 않았다.
  - PowerShell, claude-postgresql: 앱 생성 → 스키마 15개 → 서버(HTTP 200) → 채팅 "영화는 모두 몇 편이야?"에 1000. 118초. Ctrl+C 로 꺼짐.
  - `.bat`, codex-mongodb: 앱 생성 → `schema.bat` 23개 → `start.bat`(HTTP 200) → 채팅 답 200. 337초. 문서 3건을 달라는 질문에 8건을 보였다(이 이슈는 서버와 프롬프트를 바꾸지 않았다. 이유는 확인하지 않음).
  - 막혀야 성공인 것: Restricted 에서 `npm --version` 은 막혔다.
- 확인하지 못함: Windows 10, Docker 방식(이 PC 에 Docker 없음), Gemini 로 끝까지 따라 하기, 새 PC 에서 CLI 설치 명령 실행(주소는 200).

### 2026-12-25 18:00 after 1. 테스트·검사와 검토

첫 커밋 24f25e23ade51db509212d40c1a6d4579852762f 뒤 독립 검토를 맡겨 결과를 기다리는 중.
사용자: "좀 진행중인 단계를 명확하게 말해"
단계가 끝나지 않음.

### 2026-12-25 18:05 after 1. 테스트·검사와 검토

독립 검토: Claude Code 서브에이전트(claude-opus-5-6), 약 3분, 대상 24f25e23ade51db509212d40c1a6d4579852762f. 지적 9개: 적합 8개 가운데 7개 반영, 1개(8번)는 범위 밖이라 PR 확인에서 알림. 9번은 일부만 적합이라 그만큼 반영.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | `src/windows-readme.ts`, `WINDOWS_SETUP` 두 벌, before 6 기록 | "서버는 스키마 인덱스를 시작할 때만 읽는다"가 틀림 | 적합, 반영 | `server.ts` 15개 모두 질문마다 `buildSystemPrompt()` 를 부르고, claude-mysql 의 그 함수는 `index.md` 와 매핑 파일을 다시 읽는다. 문장을 지웠다. before 6 의 그 줄은 틀린 기록이다 |
| Claude Code | `README` 두 벌 | 마지막 자동 실행 질문의 답과 화면의 `npm` 명령 안내가 없음 | 적합, 반영 | `src/index.ts` 의 `main()` 끝. 따라 하기에서 PowerShell 은 Yes, `.bat` 은 No 로 답했고 둘 다 됐다 |
| Claude Code | `README` 두 벌 | "Docker 새 DB 모드 (검증 완료)" 표가 Windows 절과 부딪침 | 적합, 반영 | Docker 표에 Windows 는 확인하지 않았다고 적음. 기존 DB 표는 두었다: `docs/test-cases/results/` 에 Windows 15개 조합의 결과가 있다 |
| Claude Code | `WINDOWS_SETUP` 두 벌 | TypeError 의 원인을 "20.19 보다 낮으면"이라고 함 | 적합, 반영 | 18.20.8 에는 `ArrayBuffer.prototype.resizable` 이 없고 20.19.0 에는 있다. "Node.js 18"로 고침 |
| Claude Code | `src/windows-readme.ts` | 함수가 길다 | 적합, 반영 | 표 셋과 Docker 안내를 함수로 나눔 |
| Claude Code | `src/index.ts`, 스펙 7절 | 템플릿에 README 가 없는데 있는지 봄. 주석과 스펙이 낡음 | 적합, 반영 | 조건을 줄이고 주석과 스펙을 고침 |
| Claude Code | `src/windows-readme.ts` Docker 안내 | MySQL·MSSQL 에 `DB_DATABASE` 안내가 없음 | 적합, 반영 | 시험을 더함. 그 값을 지우면 `mysql DB_DATABASE` 로 실패하는 것을 봄 |
| Claude Code | `generate-schema.ts` 15개, 루트 `package.json` | Node 하한이 18 로 남음 | 사실, 범위 밖 | PR 확인에서 알림 |
| Claude Code | 새 문서의 "앱" | 용어집은 Scaffolded Project 에 "App" 을 피하라고 함 | 일부 적합, 반영 | `WINDOWS_SETUP` 에서 만들어진 폴더를 가리킨 곳을 "프로젝트"로 고침. "채팅 앱"은 제품을 설명하는 말이라 둠 |

반영 뒤 다시 돌림: 시험 20, 21, 105 통과(건너뜀 0), `scripts/check.sh` 와 `templates` 15개 통과, Mac 45개 1067 파일 같음.

### 2026-12-25 18:06 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인: Claude Code 서브에이전트(claude-opus-5-6), 대상 24f25e23ade51db509212d40c1a6d4579852762f..7f0a62fdb9519ba47a0611008deb6b45b4a9a94b. 지적 1개(낮음), 적합, 반영: "앱"을 고치며 `WINDOWS_SETUP` 두 벌의 WSL 문장에서 한정어가 빠져 Docker Desktop 에도 필요 없다고 읽혔다. "만들어진 프로젝트에는"을 넣었다. 반영 뒤 `scripts/check.sh` 통과.

### 2026-12-25 18:07 after 1. 테스트·검사와 검토

마지막 확인: Claude Code 서브에이전트(claude-opus-5-6), 약 20초, 대상 7f0a62fdb9519ba47a0611008deb6b45b4a9a94b..2793ab24387a7714a29e5522336a36693be8fead. 지적 없음.

### 2026-12-25 18:07 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/353 (라벨 `risk:low`: 파급 범위 하나)

### 2026-12-25 19:32 after 3. PR 확인

사용자: "이거 시연 필요한 이슈인가요?" → 화면과 앱 동작이 그대로라 필요 없다고 답함.
사용자: "네 머지하세요" → 승인.

### 2026-12-25 19:34 after 4. 머지

PR #353 을 `cd2e3946d7d7a02546a68e94bb08a4c8dd04a351` 로 머지했다. 머지 전 `MERGEABLE`, CI `check` 통과.
바로 앞에 #311 이 `src/index.ts` 를 바꿔 머지돼 있어서, 합쳐진 `main` 에서 다시 돌렸다(2026-12-25): `scripts/check.sh` 통과, `windows-readme` 와 `line-endings` 20개, `windows-bat` 과 `gemini-install` 126개 통과(건너뜀 0). `scripts/check.sh templates` 는 `main` 과 달라진 템플릿이 없어 검사한 것이 없다. Mac 앱의 README 비교는 합친 뒤 다시 하지 않았다.

### 2026-12-25 19:35 after 5. 회고

겪은 일:
- 브레인스토밍 답 대기로 멈춤, 사용자가 상황을 되물었는데 같은 질문을 되풀이함(before 6 의 `사용자:` 네 줄): 올리지 않음, 아래. 실수 문제집 항목 82
- PR 확인 대기로 멈춤: 올리지 않음, 정해진 멈춤
- 사용자: "좀 진행중인 단계를 명확하게 말해": 제안 1, 실수 문제집 항목 82
- 사용자: "이거 시연 필요한 이슈인가요?": 올리지 않음, PR 확인에서 "채팅 화면은 바뀌지 않았다"고 알렸고 시연이 필요한지는 이 이슈에 관한 질문이다
- 검토 지적 8번(`generate-schema.ts` 15개의 Node 18 하한): PR 확인에서 알림
- 배포 목록에 `docker`·`seeds` 가 없음, Mac 앱 README 의 부정확함: PR 확인에서 알림
- 서버가 스키마 인덱스를 시작할 때만 읽는다고 적음: 이 이슈에서 고침, 실수 문제집 항목 83
- "앱"을 고치다 WSL 문장의 뜻이 바뀜: 이 이슈에서 고침, 실수 문제집 항목 84
- 따라 하기 시험이 질문 둘에서 차례로 멈춰 다시 돌림: 이 이슈에서 고침, 실수 문제집 항목 85
- 첫 Mac 비교가 시험 폴더 이름 때문에 모두 다르다고 나와 다시 돌림: 올리지 않음, 일회용 비교의 실수이고 바로 고쳤다
- 이슈 주소의 저장소 이름을 틀리게 적어 기록을 다시 만듦: 올리지 않음, 내 실수. 실수 문제집 항목 86
- before 7~9 를 모두 17:37 에 적음: 올리지 않음, 내 실수. 실수 문제집 항목 87
- 이슈에 적힌 `TODO.md`, `ROADMAP.md` 가 저장소에 없고 "WSL 권장"이 맞지 않음: 올리지 않음, 브레인스토밍에서 걸러졌다

제안:
1. 안내 문서: 진행 메시지의 첫 줄에 지금 단계, 돌아가는 일, 사용자가 할 일이 있는지를 적는다
   - 겪은 일: 검토를 기다리는 동안 단계를 밝히지 않고 결과만 알려 사용자가 단계를 명확하게 말하라고 했다(after 1 의 18:00 항목)
   - 고칠 곳: `CLAUDE.md` "소통"에 한 줄: "진행 메시지는 첫 줄에 전체 가운데 몇 단계인지(쉬운 말로), 지금 무엇이 돌아가는지, 사용자가 할 일이 있는지를 적는다."
   - 이미 막는가: 아니다. 멈출 때의 메시지만 정해져 있고(`CLAUDE-snippet.md`, 워크플로우의 "멈출 때"), 진행 메시지에 단계를 적으라는 글은 없다
   - 환경 탓인가: 그렇다. 사용자가 말로 부탁했고 문서에 없다
   - 되풀이되는가: 그렇다. 사용자가 말로 부탁함. `0291-sync-reference-docs.md` 에서도 "지금 뭐하는 중이야?" 등 세 번 물었다
   - 적절: 반박을 버텼다. 그 말을 바로 막고, 드는 것은 메시지마다 한 줄이다. 이 PC 의 메모리에는 이미 적었지만 다른 PC 의 세션에는 닿지 않는다. 멈출 때의 메시지는 이미 첫 줄 규칙이 둘 있어 반박대로 뺐다

올리지 않는 것:
- 고르지 않고 진행하라고 하면 추천대로 정한다: 반박됨. 사용자의 말은 대부분 진행하라는 말이 아니라 상황을 묻는 말이어서 이 문구로는 되풀이를 막지 못하고, 사용자만 정할 결정을 "진행해"만으로 넘기게 된다

실수 문제집의 제목에서 찾은 것: "질문", "답"(4, 5, 7, 9), "확인하지 않고"(10, 69), "새 오류"(38, 56, 72), "몰아서"(11 부터 78 까지 되풀이). 항목 85 는 30번과 비슷하다.

### 2026-12-25 19:35 after 6. 최종 기록

결과: Windows 11 사용자가 README 만 보고 앱을 만들고 띄울 수 있다. 만들어진 Windows 앱 15개 조합이 모두 Windows 용 README 를 받는다. Mac 앱의 README 를 만드는 코드는 그대로다. PR #353 을 `cd2e3946d7d7a02546a68e94bb08a4c8dd04a351` 로 머지했다.
확인하지 못함: Windows 10, Docker 방식, Gemini 로 끝까지 따라 하기, 새 PC 에서 CLI 설치 명령 실행. 따라 하기를 마친 뒤 고친 문장은 처음부터 다시 따라 하지 않았다.
