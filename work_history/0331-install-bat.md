# #331 [Windows] install.bat 이 14개 조합에서 중간에 멈추는 문제 수정

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/331 |
| 브랜치 | issue/331-install-bat |
| 이슈 카테고리 | |
| 시작 시간 | 2026-12-24 12:29 |
| 완료 시간 | |
| PR | |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|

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
