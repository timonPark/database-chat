# #73 [Windows] 라인 엔딩(CRLF/LF) 및 실행 권한 처리 방침 정리

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/73 |
| 브랜치 | issue/73-line-endings |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 08:10 |
| 완료 시간 | |
| PR | |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|

## 이력

### 2026-12-24 08:10 before 1. 이슈 식별자 받기

73번. 세션 브리핑(`.claude/issue-briefs/issue-73.md`)으로 받았다.

### 2026-12-24 08:10 before 2. 이슈 읽기

`gh issue view 73`: OPEN, 라벨 `platform:windows` 만(이슈 카테고리 라벨 없음), 마일스톤 없음, 막는 이슈 없음, 댓글 없음. 부모는 에픽 #2.

### 2026-12-24 08:10 before 3. 브랜치 생성

`origin/main`(ff63838)에서 `issue/73-line-endings` 를 만들었다. 원래 폴더는 `C:/Project/database-chat`(main).

### 2026-12-24 08:10 before 4. worktree 로 들어가기

`npm ci` 와 예전 기록 복사를 마쳤고 `git status --short` 에 아무것도 나오지 않았다.

### 2026-12-24 08:10 before 5. 이슈 기록 생성 · 진행 표시

이 파일을 만들었다. 설정의 GitHub 프로젝트가 `없음` 이라 진행 표시는 건너뛴다.

### 2026-12-24 08:23 before 6. 브레인스토밍

- `.bat` 의 줄 끝을 시험하느라 cmd 를 한꺼번에 여러 개씩(처음에는 최대 36개) 되풀이해 띄웠다. 시험 도구를 여러 번 고쳐 다시 돌렸다.
- 사용자: 아니 몇개를 올리는거에요
- 단계가 끝나지 않음.

### 2026-12-24 08:23 before 6. 브레인스토밍

- 사용자: 적당히 해야지 적당히 10개 이하로만 유지하세요
- 이후의 시험은 프로세스를 동시에 10개 이하로 띄우고 필요한 몇 건만 돌린다.
- 단계가 끝나지 않음.

### 2026-12-24 08:24 before 6. 브레인스토밍

확인한 사실 (2026-12-24, Windows 11, 콘솔 코드 페이지 949, npm 과 LLM CLI 는 가짜):
- `templates/windows` 의 `.bat` 60개를 장면 3가지(설치 전, .env 없음, 정상)로 돌렸다. LF 면 180건 모두 실패한다(줄이 잘려 명령으로 읽힌다). CRLF 면 `start`, `schema`, `erd` 135건은 모두 할 일을 했고, 그중 mongodb 의 `erd.bat` 3건에 주석 한 줄이 명령으로 읽힌 오류 문구가 섞였다. `install.bat` 은 45건 가운데 42건이 실패했다.
- CRLF 에서도 `install.bat` 이 실패하는 것은 줄 끝 때문이 아니다. 15개 가운데 14개(claude-mongodb 를 뺀 모두)가 `echo   DB_DATABASE=<데이터베이스명>`(oracle 은 `<서비스명>`)을 이스케이프하지 않았다.
- 처음의 시험은 콘솔 없이 띄워 `chcp 65001` 이 듣지 않았으므로 버렸고, 위 숫자는 작업마다 숨긴 콘솔을 준 마지막 시험의 것이다.
- `.gitattributes` 만으로는 이미 받아 둔 작업 폴더의 파일이 바뀌지 않는다(저장소 안의 내용은 그대로 LF 라 git 이 다시 풀지 않는다). 그런 Mac 폴더에서 `npm publish` 하면 LF 인 `.bat` 이 배포된다. 그래서 스캐폴더가 프로젝트를 만들 때도 맞춘다.
- 스캐폴더가 만드는 `install.bat`, `start.bat` 은 어느 OS 에서든 LF 다(템플릿 리터럴은 LF 로 정해진다). `install.bat` 은 팁 줄만 CRLF 라 섞여 있다. 이 생성은 Mac 템플릿에만 쓰인다. Windows 템플릿은 자기 `.bat` 이 복사된다.

만들 것:
- `.gitattributes`: `*.sh` 는 LF, `*.bat` 과 `*.ps1` 은 CRLF
- 스캐폴더: 만든 프로젝트의 `.bat` 은 CRLF, `.sh` 는 LF 로 맞춘다(복사한 것과 생성한 것 모두)
- `docs/windows-platform-spec.md` 에 줄 끝과 실행 권한(`mode: 0o755` 는 Windows 에서 뜻이 없음) 절

만들지 않을 것:
- `install.bat` 의 이스케이프와 `erd.bat` 의 주석: 열린 #74(`install.bat`, `start.bat` 실기기 검증)의 일이다. PR 확인에서 알린다
- 그 밖의 파일(`.ts`, `.json`, `.md`)의 줄 끝, 사용자의 git 설정
- Mac 템플릿 파일의 내용

완료 기준과 확인 수단:
1. Windows 에서 새로 받으면 `.sh` 는 LF, `.bat` 은 CRLF 다: 새 복제본에서 `git ls-files --eol`
2. `.bat` 이 LF 로 들어 있는 패키지로 스캐폴드해도 만든 프로젝트의 `.bat` 은 CRLF 이고 돈다: LF 복제본을 `npm pack` 해 설치하고 가상 터미널로 스캐폴드한 뒤 `start.bat` 을 돌린다
3. 스캐폴더가 `.sh` 는 LF 로, `.bat` 은 CRLF 로 맞춘다: 테스트
4. macOS, Linux 의 실제 실행은 이 PC 에서 확인할 수 없다: 확인하지 못함으로 적고 PR 확인에서 부탁한다

구현 방법: 파일을 쓰는 곳마다 바꾸지 않고, 파일을 다 만든 뒤 한 번 훑는 함수 하나(`src/line-endings.ts`)로 한다. 복사한 `.bat` 과 `seed.sh` 까지 한 곳에서 맞춰지고 따로 테스트할 수 있다. `* text=auto` 는 이슈가 말하지 않았고 모든 파일에 닿아 넣지 않는다.

여쭐 것: 없음. 이슈 카테고리: FIX (LF 인 `.bat` 이 돌지 않는 버그를 고친다. 설정 파일은 그 수단이다).

### 2026-12-24 08:24 before 7. 이슈 카테고리 확정

FIX. 이슈에 카테고리 라벨이 없어 `FIX` 라벨을 붙인다.

### 2026-12-24 08:24 before 8. 과거 기록 확인

`work_history/` 의 FIX 기록 5개와 "crlf, 줄바꿈, 줄 끝, .bat, autocrlf" 로 찾았다. 같은 일을 한 기록은 없다. 관련: `0290-github-project.md`(#73 이 안 됐고 `.bat` 60개가 LF 라고 적음), 실수 문제집 21, 24번(이 PC 의 작업 폴더가 CRLF 인 것을 보지 않고 일회용 스크립트로 고침).

### 2026-12-24 08:24 before 9. 플랜 작성

1. `scripts/tests/line-endings.test.mjs` 를 먼저 쓰고 실패를 본다: git 의 줄 끝 설정, 만든 프로젝트의 줄 끝. 확인: 실패 출력
2. `.gitattributes` 와 `src/line-endings.ts` 를 만들고 `src/index.ts` 에서 부른다. 확인: 테스트 통과
3. `docs/windows-platform-spec.md` 12절. 확인: 부록의 형식 다섯 가지
4. 실제 확인(프로세스는 동시에 10개 이하): 새 복제본의 줄 끝, LF 로 묶은 패키지로 스캐폴드한 프로젝트의 줄 끝과 `start.bat` 실행. 바꾸기 전과 견준다

### 2026-12-24 08:25 FIX 1. 버그 재현 대기

기다리지 않았다. 버그를 이 PC 에서 직접 재현했고(before 6), 테스트로도 고치기 전에 실패하는 것을 보았다.
`node --import tsx --test scripts/tests/line-endings.test.mjs` → pass 0, fail 2, skipped 1
- git 설정: 기대 `lf, crlf, crlf`, 실제 `unspecified` 셋
- 만든 프로젝트: `ERR_MODULE_NOT_FOUND ... src/line-endings.ts` (함수가 아직 없음)
- 건너뜀 1: 실행 권한 유지. Windows 에는 실행 권한이 없다

### 2026-12-24 08:25 FIX 2. 코드 수정

`.gitattributes`, `src/line-endings.ts` 를 만들고 `src/index.ts` 의 스크립트 생성 뒤 두 곳(지원 조합, 미지원 조합)에서 부른다. `docs/windows-platform-spec.md` 에 12절을 더했다. 같은 테스트: pass 2, fail 0, skipped 1.

### 2026-12-24 08:28 FIX 3. 테스트·검사 통과

2026-12-24, Windows 11 에서 돌린 결과.
- `scripts/check.sh`: 통과(CLI 빌드, 시작 화면의 이름. 첫 질문과 실행 권한은 Windows 라서 확인하지 못함). `scripts/check.sh templates`: 달라진 템플릿 없음
- `node --import tsx --test scripts/tests/line-endings.test.mjs`: pass 2, fail 0, skipped 1(실행 권한 유지. Windows 에는 실행 권한이 없어 Mac 이나 Linux 에서만 돈다)
- 새 복제본(`core.autocrlf=true`)의 `git ls-files --eol`: `.bat` 64개 `w/crlf`, `.sh` 19개 `w/lf`
- `core.autocrlf=false` 로 받은 폴더(모두 LF)를 `npm pack` 해 설치하고, 가상 터미널로 claude-mysql 을 스캐폴드해 `start.bat` 을 돌림(코드 페이지 949, npm 은 가짜):
  - 이전: `.bat` 4개가 LF. `.env` 가 없을 때와 있을 때 모두 줄이 명령으로 읽혀 깨지고, 있을 때도 npm 을 부르지 못함
  - 이후: `.bat` 4개가 CRLF. 없을 때 `.env` 안내를 보이고 1 로 끝나고, 있을 때 `npm start` 를 부르고 0 으로 끝남
- `process.platform` 만 `darwin` 으로 바꿔 claude-mysql, Docker, 샘플 데이터로 스캐폴드: 이전과 이후가 다른 파일은 `install.bat` 과 `start.bat` 뿐이고 CR 을 빼면 같다. `.sh` 4개는 둘 다 LF 다. 실제 Mac 에서 확인한 것은 아니다

### 2026-12-24 08:28 after 1. 테스트·검사와 검토

- 실행과 검사: FIX 3 의 결과 그대로다(그 뒤로 코드가 바뀌지 않았다). 건너뛴 테스트 1개(실행 권한 유지)는 이번 변경을 다루지만 이 PC 에서 돌릴 수 없어 확인하지 못함으로 둔다.
- 내놓는 것 셋이 모두 있다: `.gitattributes`, 스캐폴더의 줄 끝 맞춤, `docs/windows-platform-spec.md` 12절. 지우거나 이름을 바꾼 것, 더한 결정 기록은 없다.
- 단계가 끝나지 않음. 독립 검토가 남았다.
