# #331 [Windows] install.bat 이 14개 조합에서 중간에 멈추는 문제 수정

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/331 |
| 브랜치 | issue/331-install-bat |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 12:29 |
| 완료 시간 | |
| PR | https://github.com/timonPark/database-chat/pull/333 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 12:54 | PR 확인 대기 | 2026-12-24 15:19 |

## 이력

### 2026-12-24 12:29 before 1. 이슈 식별자 받기

331번. 사용자가 "해당 내용 이슈로 등록하고 바로 진행해 주세요"라고 했다.

### 2026-12-24 12:29 before 2. 이슈 읽기

OPEN, 라벨 `FIX`, `platform:windows`, 막는 이슈 없음, 댓글 없음. 부모는 에픽 #2.

### 2026-12-24 12:29 before 3. 브랜치 생성

`origin/main` 에서 `issue/331-install-bat` 를 만들었다. 원래 폴더는 `C:/Project/database-chat`(main).

### 2026-12-24 12:29 before 4. worktree 로 들어가기

준비 명령이 성공했고 `git status --short` 에 아무것도 나오지 않았다.

### 2026-12-24 12:29 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-24 12:41 before 6. 브레인스토밍

- 원인 셋을 확인했다. ① 괄호 블록 안의 이스케이프하지 않은 `<데이터베이스명>`, `<서비스명>`(14개) ② 괄호 블록 안의 `(agy)`(Gemini 5개) ③ 한글(UTF-8)이 든 줄이 바로 이어지면 cmd 가 다음 줄의 중간부터 명령으로 실행한다(주석, `echo`, 괄호 블록 모두).
- ③은 이슈에 적은 "mongodb `erd.bat` 3개의 주석"보다 넓다. `erd.bat` 15개와 `install.bat` 의 CLI 안내에서도 났다. 완료 기준 "cmd 의 오류 문구가 나오지 않는다"에 드는 것이라 함께 고친다.
- 무작위 문장으로 잰 것(949 가 아닌 기본 콘솔, 동시에 3개): 한글 네 줄이 이어지면 238번 중 143번, 괄호 안에서는 264번 중 157번 실패. 사이에 영문 줄, `echo.`, `rem` 이 있으면 1,004번 중 0번. 그 전에 잰 한 번은 난수가 허술해 같은 입력이 되풀이돼 버렸다.
- 정한 것: 화면 문구는 그대로 둔다. 이어진 한글 주석은 영어로 옮기고, 이어진 한글 `echo` 사이에는 `rem` 을 둔다. 사용자만 정할 것은 없었다.
- ③의 내부 원리(cmd 가 왜 줄 위치를 잃는지)는 확인하지 못했다.

### 2026-12-24 12:41 before 7. 이슈 카테고리 확정

`FIX`.

### 2026-12-24 12:41 before 8. 과거 기록 확인

`work_history/0073-line-endings.md` 와 실수 문제집 30~32번을 봤다. 한 번에 하나씩, 콘솔을 두고 창만 숨겨 돌린다. #73 이 "mongodb `erd.bat` 3건만"이라고 적은 것은 이번에 재 보니 15개 모두였다(설치 전에 돌리는 경우).

### 2026-12-24 12:41 before 9. 플랜 작성

1. `scripts/tests/windows-bat.test.mjs` 로 재현한다 2. `templates/windows` 의 `install.bat`, `schema.bat`, `erd.bat` 을 고친다 3. `docs/windows-platform-spec.md` 12절을 고친다 4. 검사, 진짜 npm 으로 만든 앱에서 `install.bat`

### 2026-12-24 12:41 FIX 1. 버그 재현 대기

테스트로 재현하는 버그라 멈추지 않았다. 고치기 전 템플릿에서 `windows-bat.test.mjs`: tests 90, pass 30, fail 60, skipped 0 (`install.bat` 30, `erd.bat` 15, 이어진 한글 줄 15).

### 2026-12-24 12:41 FIX 2. 코드 수정

`.bat` 45개(`install`, `schema`, `erd` × 15)와 12절을 고쳤다. `echo` 줄의 차이는 이스케이프 기호뿐이다. `start.bat` 은 바꾸지 않았다.

### 2026-12-24 12:41 FIX 3. 테스트·검사 통과

`windows-bat.test.mjs`: tests 90, pass 90, fail 0, skipped 0. `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함). `scripts/check.sh templates` 는 Windows 템플릿의 타입 검사 통과.

### 2026-12-24 12:52 FIX 3. 테스트·검사 통과

진짜 npm 으로 새로 만든 claude-mysql 앱에서 `install.bat` 을 가상 터미널로 돌렸다.
- `.env` 없음: 다섯 단계를 지나 `.env` 를 만들고(`.env.example` 과 같음), 키를 누르자 `npm start` 까지 갔다. 예시 접속 값이라 서버는 `MySQL 연결 실패` 로 끝났다(앱의 원래 동작).
- `.env` 있음: 서버가 떠 http://localhost:3111 이 200 을 돌려줬고 `.env` 는 그대로였다. DB 는 `mysql2` 로 흉내 낸 서버다. Mac 의 시험용 DB(10.100.19.71)는 다섯 포트 모두 응답하지 않았다.
- `docs/test-cases/run-cases.mjs` 는 돌리지 않았다: 시험용 DB 에 닿지 않는다. 바뀐 것은 `.bat` 뿐이고 서버와 채팅 코드는 그대로다.

### 2026-12-24 12:52 after 1. 테스트·검사와 검토

독립 검토: Claude Code 서브에이전트(claude-opus-5-6), 커밋 4ecf1e3f1130caa9e9b1cb2f8b2187319ba35eac, 약 7분 49초(468642ms). 지적 5건, 모두 낮음. 실제 파일의 출력을 한글을 `x` 로 바꾼 파일과 435개 상황에서 비교해 차이가 없었다고 했다.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | scripts/tests/windows-bat.test.mjs:53,66,74 | node 가 없거나 `npm install` 이 실패하는 갈래를 보지 않는다 | 적합, 반영 | 두 갈래의 테스트를 더했다. `exit /b 1` 을 없애면 실패한다. 안내 문구를 줄마다 견주는 것과 없는 라벨은 넣지 않았다(문구를 고칠 때마다 테스트도 고쳐야 한다) |
| Claude Code | scripts/tests/windows-bat.test.mjs:44 | node 폴더에 진짜 CLI 가 있으면 틀리게 실패한다 | 적합, 반영 | node 도 가짜로 두고 그 폴더를 PATH 에서 뺐다 |
| Claude Code | scripts/tests/windows-bat.test.mjs:58 | `.DS_Store` 를 조합으로 센다 | 적합, 반영 | 폴더만 센다. 그 파일을 두고 돌려 실패가 없었다 |
| Claude Code | docs/windows-platform-spec.md:296 | 이스케이프 규칙이 좁다 | 적합, 반영 | `<`, `>`, `&`, `\|` 는 블록 밖에서도 붙인다고 고쳤다 |
| Claude Code | docs/windows-platform-spec.md:288 | `erd.bat` 의 오류가 빠졌다 | 적합, 반영 | 한 문장을 더했다 |

반영 뒤: `windows-bat.test.mjs` tests 105, pass 105, fail 0, skipped 0. `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함). 템플릿은 그 뒤로 바뀌지 않아 `scripts/check.sh templates` 는 다시 돌리지 않았다.
- 단계가 끝나지 않음. 뒤에 바뀐 것의 확인이 남았다.

### 2026-12-24 12:53 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인(`git diff 4ecf1e3`): Claude Code 서브에이전트(claude-opus-5-6). 걸린 시간은 알림에 없어 적지 못함. 지적 1건(낮음): 12절의 검증 방법에 node 도 가짜라는 말이 빠짐 → 적합, 고쳤다(문서의 낱말뿐이라 시험은 다시 돌리지 않았다). `windows-bat.test.mjs` 105개 통과를 그쪽에서도 확인했다.

### 2026-12-24 12:54 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/333 (라벨 `FIX`, `platform:windows`, `risk:low`)

### 2026-12-24 15:19 after 3. PR 확인

- PR 주소, 확인 결과, 확인하지 못한 것, CI 가 돌지 않은 이유(바뀐 파일이 `paths` 에 들지 않음)를 알렸다.
- 사용자: 화면 검증 할  수있나요?
- 사용자: db url 이 바뀐었나요? / 10.100.1.23
- 새 주소의 다섯 DB 포트는 열려 있었다. `dbuser` 의 비밀번호는 저장소에 없어(시드가 무작위로 만든다) 진짜 DB 로는 확인하지 못했다. 앞서 MongoDB 는 27018 이 아니라 27017 을 봤던 것도 바로잡아 알렸다.
- 메모장으로 `.env` 를 열어 비밀번호를 넣어 달라고 했다가 지적받았다. 사용자: 뭐하는거에요 지?금 / 장난치지 마세요 설정은 본인이 하는거지 저보고 시키지 마세요 / 그리고 메모장 열었으면 본인이 닫으세 요
- 흉내 DB 로 고친 `install.bat` 을 보이는 창에서 돌리고 브라우저로 채팅 화면을 열어 시연했다. 사용자: 시연하면 본인이 꺼요. 창과 서버를 모두 껐다.
- 사용자가 "머지해주세 요"로 승인했다.
