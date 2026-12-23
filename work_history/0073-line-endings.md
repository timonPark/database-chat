# #73 [Windows] 라인 엔딩(CRLF/LF) 및 실행 권한 처리 방침 정리

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/73 |
| 브랜치 | issue/73-line-endings |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2026-12-24 08:10 |
| 완료 시간 | 2026-12-24 08:46 |
| PR | https://github.com/timonPark/database-chat/pull/327 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-24 08:34 | PR 확인 대기 | 2026-12-24 08:44 |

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

### 2026-12-24 08:32 after 1. 테스트·검사와 검토

독립 검토: Claude Code 서브에이전트(claude-opus-5-6), 약 2분 45초(164547ms). 지적 7건(높음 1, 중간 1, 낮음 5).

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Claude Code | src/line-endings.ts:11 | 이미 있는 폴더에 만들면 사용자의 `.bat`, `.sh` 까지 고치고 CP949 파일을 망가뜨린다 | 적합, 반영 | 이름을 인자로 주면 폴더가 있는지 보지 않는다(`src/index.ts` main). 폴더를 훑지 않고 템플릿에 있는 `.bat` 과 스캐폴더가 쓰는 파일만 맞추게 바꿨다. 테스트를 더했고, 프로젝트 폴더를 훑게 깨뜨리면 "폴더에 원래 있던 파일은 그대로 둔다"가 실패한다 |
| Claude Code | docs/windows-platform-spec.md:287 | `install.bat` 은 14개 조합에서 여전히 실패하고, #74 에 그 내용이 없다 | 사실, 범위 밖 | 문서의 "#74 에서 다룬다"를 "아직 고치지 않았다"로 바꿨다. 어떻게 할지는 PR 확인에서 여쭌다 |
| Claude Code | docs/windows-platform-spec.md:290 | `.ps1` 도 스캐폴더가 맞추는 것으로 읽힌다 | 적합, 반영 | 지금 `.ps1` 은 없다. 문서에 생기면 `.bat` 과 같이 다루라고 적었다 |
| Claude Code | scripts/tests/line-endings.test.mjs:48 | 실행 권한 테스트가 어디서도 돌지 않는다 | 적합, 반영 | 이제 `.sh` 를 다시 쓰지 않아 권한을 건드리지 않는다. 테스트를 뺐다 |
| Claude Code | src/line-endings.ts:11 | Node 18.0~18.16 은 하위 폴더를 훑지 않는다 | 적합, 반영 | 하위 폴더를 훑는 코드를 없앴다 |
| Claude Code | docs/windows-platform-spec.md:293 | 받아 둔 폴더를 맞추는 방법이 "새로 복제" 뿐이다 | 적합, 반영 | 파일을 지우고 다시 푸는 방법을 적었다 |
| Claude Code | FIX 3 | npm 패키지에 `docker/`, `seeds/` 가 없으므로 확인한 범위를 나눠 적어야 한다 | 적합, 반영 | `npm pack --dry-run`: seeds 0, docker 0. 누락은 전부터 있던 문제다. PR 에 나눠 적는다 |

반영 뒤 다시 돌린 결과:
- `node --import tsx --test scripts/tests/line-endings.test.mjs`: pass 3, fail 0, skipped 0. `toCrlf` 의 `\r?` 를 빼면 "줄 끝이 섞여 있어도 한 가지로 맞춘다"가 실패한다. 구현 파일은 복사본으로 되돌렸고 `cmp` 로 같다
- `scripts/check.sh` 통과(Windows 라서 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 는 달라진 템플릿 없음
- LF 로 묶은 패키지로 claude-mysql 을 이미 있는 폴더에 스캐폴드: `.bat` 4개 모두 CRLF, 미리 둔 CP949 `mine.bat` 과 CRLF `mine.sh` 는 그대로. `start.bat` 은 `.env` 가 없으면 안내를 보이고, 있으면 `npm start`(가짜)를 부른다
- `process.platform` 만 `darwin` 으로 바꿔 Docker, 샘플 데이터로 스캐폴드(패키지에 없는 `seeds`, `docker` 는 넣어 줌): `.bat` 2개는 CRLF, `.sh` 4개는 LF. CRLF 로 넣은 `seed.sh` 도 LF 로 나왔다. FIX 3 의 같은 확인에서도 `seeds`, `docker` 를 넣어 주었다
- 바로잡음: before 6 의 구현 방법과 FIX 2 의 "두 곳에서 부른다"는 더는 맞지 않는다. 이제 `writeTemplateBatFiles()`, `toCrlf()`, `toLf()` 로 파일을 쓰는 곳에서 맞춘다
- 단계가 끝나지 않음. 뒤에 바뀐 것의 확인이 남았다.

### 2026-12-24 08:34 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인(`git diff 24bcede`): Claude Code 서브에이전트(claude-opus-5-6), 걸린 시간은 알림에 없어 적지 못함. 지적 없음.
- 그 확인에서 `toLf` 를 아무 일도 하지 않게 바꾸면 "줄 끝이 섞여 있어도 한 가지로 맞춘다"가 실패하는 것을 보았다고 한다. 테스트 셋 모두 깨뜨리면 실패하는 것을 본 셈이다(git 설정 테스트는 FIX 1 의 실패).
- `src/index.ts` 가 `toCrlf`, `toLf` 를 부르는 것은 자동 테스트가 보지 않는다. 근거는 위의 직접 스캐폴드한 확인이다.

### 2026-12-24 08:34 after 2. 커밋 · 푸시 · PR

PR: https://github.com/timonPark/database-chat/pull/327 (라벨 `FIX`, `platform:windows`, `risk:low`)

### 2026-12-24 08:37 after 3. PR 확인

- PR 주소와 정해 주실 것 둘(`install.bat` 버그를 새 이슈로, npm 패키지에 빠진 `seeds/`, `docker/` 는 #9 에서)을 알렸다. CI(`check`)는 통과했다.
- 사용자: 지금 터미널이 굉장히 많이 열려있는 데다 사용하는거에요?
- 08:18~08:21 의 시험이 창을 숨기지 않고 cmd 를 띄워 Windows Terminal 에 탭 54개가 남아 있었다. before 6 에서 "남은 것이 없다"고 한 것은 cmd, node, conhost 의 명령줄만 보고 한 틀린 말이었다.
- 단계가 끝나지 않음.

### 2026-12-24 08:44 after 3. PR 확인

- 터미널 창을 모두 닫았고 사용자가 닫힌 것을 확인했다("네 지금 닫혀네").
- 사용자: 제가 화면 검증 안해도 되나요?
- 화면이 바뀌지 않아 필요 없다고 답했다. `start.bat` 이 진짜 npm 으로 서버를 띄우는 것까지는 보지 않았고, Mac 은 확인하지 못했다고 알렸다.
- 사용자가 "327 머지해주세요"로 승인했다. `install.bat` 버그를 새 이슈로 등록할지는 답을 받지 못했다.

### 2026-12-24 08:46 after 4. 추가 작업 또는 머지

CI(`check`) 통과와 `MERGEABLE` 을 확인하고 `gh pr merge 327 --squash` 로 머지했다. `MERGED`, 27c7108521ee3be5d9e96a54918ae8b1ebc11f79.

### 2026-12-24 08:46 after 5. 회고

겪은 일:
- PR 확인 대기로 멈춤: 올리지 않음, 정해진 멈춤
- 사용자: 아니 몇개를 올리는거에요 / 적당히 해야지 적당히 10개 이하로만 유지하세요: 제안 1, 실수 문제집 항목 30
- 사용자: 지금 터미널이 굉장히 많이 열려있는 데다 사용하는거에요?: 제안 1, 실수 문제집 항목 31
- 사용자: 제가 화면 검증 안해도 되나요?: 올리지 않음, 한 번뿐인 질문이다. "화면 변경 없음"은 PR 확인에서 알렸다
- `.bat` 시험 도구를 여러 번 고쳐 다시 돌림: 실수 문제집 항목 30
- `grep` 으로 센 CR 개수가 틀려 Node 로 다시 셈: 올리지 않음, 되풀이되는 근거가 없다
- 가상 터미널 스캐폴드에서 패키지 매니저 질문을 빠뜨려 다시 돌림: 올리지 않음, 내 실수. 실수 문제집 항목 30 과 같은 종류다
- 스캐폴더가 사용자의 파일까지 고치게 만듦: 이 이슈에서 고침, 실수 문제집 항목 32
- 반영하지 않은 검토 지적(`install.bat` 14개가 멈춤): PR 확인에서 알림
- npm 패키지에 `seeds/`, `docker/` 가 없음: PR 확인에서 알림

실수 문제집에서 찾은 낱말: 프로세스, 동시에, 남은, 창을, 대량(없음), 일회용(21, 24, 29), 확인하지 않은 것(19, 22, 25), 사용자의 파일(없음).

제안:
1. 안내 문서: `CLAUDE.md` 에 시험이 띄우는 프로세스의 한도를 한 줄 적는다
   - 겪은 일: before 6 에서 cmd 를 최대 36개 띄웠고, after 3 에서 터미널 탭 54개가 남은 것을 사용자가 발견했다
   - 고칠 곳: `CLAUDE.md` 의 "코드 규칙" 절에 "시험하느라 직접 띄우는 프로세스는 자식까지 합쳐 동시에 10개 이하로 한다. Windows 에서는 콘솔을 없애지 말고 창만 숨기고, 끝나면 남은 터미널 창이 없는지 본다."
   - 이미 막는가: 아니다. 저장소 문서에는 확인용 서버를 끄라는 규칙(`categories.md`)만 있다. 이 PC 의 개인 메모리에는 적었지만 다른 PC 의 세션은 보지 못한다
   - 환경 탓인가: 그렇다. 사용자가 원하는 한도가 문서에 없다
   - 되풀이되는가: 그렇다. 사용자가 말로 부탁함
   - 적절: 서브에이전트의 반박을 줄인 문구로 버텼다. 한도는 36개를, 창 숨김은 탭 54개를 막았을 것이다. 함께 냈던 "몇 건으로 먼저 본다"는 반박되어 뺐다

올리지 않는 것:
- "많이 돌리기 전에 몇 건으로 먼저 본다": 반박됨. "먼저 확인하라"는 규칙은 21, 24, 29번을 막지 못했다
- `grep` 의 CR 개수: 되풀이되는 근거가 없다

바로잡음: after 1 에서 적지 못한 뒤에 바뀐 것의 확인 시간은 약 1분 37초(97062ms)다.

### 2026-12-24 08:46 after 6. 최종 기록

결과: Windows 에서 만든 앱의 `.bat` 은 배포한 폴더의 git 설정과 상관없이 CRLF 로 저장된다. 저장소도 `.sh` 는 LF, `.bat` 과 `.ps1` 은 CRLF 로 풀린다. 실행 권한이 Windows 에서 뜻이 없다는 것을 `docs/windows-platform-spec.md` 12절에 적었다. 실수 문제집에 30~32번을 더했다.
확인하지 못함: 실제 Mac 과 Linux, 진짜 npm 으로 서버가 뜨는 것까지의 `start.bat`.
남은 것: `install.bat` 14개의 이스케이프 버그(새 이슈로 등록할지 사용자의 답을 기다린다).
