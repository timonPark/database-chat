# CLAUDE.md

`create-database-chat` — 자연어로 DB를 조회하는 채팅 앱을 `npx create-database-chat` 한 줄로 스캐폴드하는 CLI. LLM provider(Claude·Gemini·Codex) × DB(MongoDB·MySQL·PostgreSQL·Oracle·MSSQL) 조합마다 템플릿이 있고, OS별로 `templates/mac/`, `templates/windows/` 에 각각 15개씩 둔다.

## 구조

- `src/index.ts` — CLI 본체. 대화형 프롬프트, 템플릿 복사, 패키지 설치. 빌드 결과는 `dist/`(git 제외).
- `templates/mac/<llm>-<db>/`, `templates/windows/<llm>-<db>/` — 스캐폴드 원본. 그 조합만의 파일을 둔다.
- `templates/shared/<OS>/<범위>/` — 여러 템플릿이 똑같이 쓰는 공유 파일. `src/compose-template.ts` 가 만들 때 템플릿과 합치고, 같은 경로가 겹치면 만들지 않는다. OS 는 `mac`·`windows`·`all`(둘 다), 범위는 `common`·`sql`(MongoDB 를 뺀 모두)·DB 이름·LLM 이름. 고치기 전에 그것을 쓰는 템플릿 모두에 맞는지 본다.
- `seeds/<db>/`, `docker/<db>/` — 샘플 데이터, 스키마 추출·스키마 인덱스 생성 프롬프트, Docker Compose.
- 루트의 `claude-mysql/` 같은 폴더는 스캐폴드해 본 테스트 프로젝트다. git 에서 제외하고 커밋하지 않는다.
- `work_history/` 의 세 자리 번호 기록은 하네스 도입 전 것이라 git 에서 제외한다. 공개 저장소에 올리지 않는다.

## 하네스 규칙

이슈 처리, 이슈 등록, 구조 점검은 이슈 하네스를 그대로 따른다. `CLAUDE-snippet.md`, `docs/issue-workflow/`, `docs/diagrams/`, `scripts/` 의 하네스 스크립트, `.claude/skills/` 는 하네스를 업데이트하면 덮어쓰이므로 여기서 고치지 않는다.

이슈 번호가 없는 수정 요청은 이슈부터 등록하고 `/issue` 로 처리한다. 어떤 수정이든 `main` 에서 직접 하지 않는다(하네스가 정한 최종 기록과 등록 문서의 푸시는 예외). 여러 이슈를 한 브랜치나 PR 에 묶거나, 검증 중에 나온 요청을 따로 쪼개는 것은 사용자가 정한다.

@CLAUDE-snippet.md

### 이슈 워크플로우 설정

워크플로우 문서는 프로젝트마다 다른 값을 이 표에서 읽는다. 가져온 스니펫의 같은 표는 자리표시다.

| 항목 | 값 |
|---|---|
| 기본 브랜치 | `main` |
| 먼저 읽을 문서 | `README.ko.md`, `docs/test-cases/README.md`. Windows 이슈면 `docs/windows-platform-spec.md`, provider 나 DB 를 다루면 `1. llm_provider/`, `2. database/` 의 해당 폴더도 |
| 용어집 | `GLOSSARY.md` (하네스의 `_피할 말_` 은 이 문서의 `_Avoid_`) |
| 결정 기록 | `docs/adr/` |
| 확인하지 못한 사실 | `docs/windows-platform-spec.md` 의 "10. 미해결" |
| worktree 준비 | `npm ci && find "<원래 폴더>/work_history" -maxdepth 1 -name '[0-9][0-9][0-9]-*.md' -exec cp {} work_history/ \;` |
| 실행과 검사 | `scripts/check.sh && scripts/check.sh templates` |
| 확인용 서버 | `scripts/dev-servers.sh start <llm>-<db>` / `scripts/dev-servers.sh stop`. Mac 템플릿만 띄운다. worktree 를 지우기 전에 `stop` 한다 |
| 코드 규칙 | `docs/issue-workflow/code-rules.md` 와 이 문서의 "코드 규칙" 절 |
| 사용자만 정하는 것 | 지원할 provider·DB·OS, 채팅 화면의 흐름과 문구, 인증 방식, LLM 에 보내는 정보의 범위, Mac 과 Windows 를 한 이슈에서 함께 고칠지 |
| 가장 위험한 실패 | DB 자격증명이나 조회한 데이터 행이 LLM 에 전달되는 것, 조회 외의 쿼리가 실행되는 것, Mac 수정이 Windows 템플릿을 깨는 것(그 반대도), 확인하지 않은 OS 를 검증됐다고 말하는 것 |
| 되돌릴 수 없는 동작 | `npm publish`, 사용자의 DB 에 쓰는 것 |
| 구조 점검 범위 | `src/`, `templates/shared/`, `templates/mac/`, `templates/windows/`, `seeds/`, `scripts/`, `docs/test-cases/run-cases.mjs` (제외: `node_modules/`, `dist/`, lock 파일). 경계는 이 문서의 "구조" 절과 `docs/windows-platform-spec.md` |
| GitHub 프로젝트 | 없음 |
| 마일스톤 | 없음 |
| 관문 | 없음 |
| 코드 리뷰 도구 | Claude Code 서브에이전트 |
| 그림 도구 | 없음 |

## 코드 규칙

- **단순함이 먼저다.** 문제를 푸는 최소한의 코드만 쓴다. 요청하지 않은 기능·설정 옵션, 한 번 쓰는 코드의 추상화, 일어날 수 없는 상황의 오류 처리를 만들지 않는다. 200줄이 50줄로 되면 다시 쓴다.
- **외과적으로 수정한다.** 바뀐 모든 줄이 요청과 직접 이어져야 한다. 인접한 코드·주석·서식을 "개선"하지 않고, 기존 스타일을 맞춘다. 관련 없는 죽은 코드는 지우지 않고 알린다. 내 변경 때문에 안 쓰게 된 import·변수·함수는 지운다.
- **위험도 라벨.** ① 파급 범위, ② 변경 주기(오래 안정적이던 핵심 코드인지), ③ 민감도(provider 인증, DB 자격증명, 서버 내부 엔드포인트) 가운데 해당하는 개수로 PR 에 `risk:low`(1), `risk:medium`(2), `risk:high`(3) 를 붙인다. 근거는 PR 의 "지금 머지하면 생기는 위험"에 적는다. 참고용이며 작업이나 머지를 막지 않는다.
- 템플릿의 동작을 바꾼 이슈는 고친 템플릿으로 새로 스캐폴드한 앱에서 `docs/test-cases/run-cases.mjs` 도 돌린다. 시스템 프롬프트를 바꿨으면 `docs/test-cases/README.md` 의 "시스템 프롬프트를 바꿨을 때"대로 되풀이해 비교한다.
- 시험하느라 직접 띄우는 프로세스는 세션 하나에서 자식과 서브에이전트가 띄운 것까지 합쳐 동시에 10개 이하로 한다. `scripts/check.sh` 처럼 저장소가 정한 명령을 그대로 돌릴 때는 세지 않는다. Windows 에서는 콘솔을 없애지 말고 창만 숨긴다(이유는 `docs/windows-platform-spec.md` 12절). 끝나면 띄운 프로세스와 터미널 창이 남지 않았는지 본다.
- 문서끼리 어긋나면 임의로 정하지 않고 사용자에게 알린다.

## LLM provider 인증

- 모든 provider 템플릿은 로컬에 설치된 CLI(`claude`, `gemini`, `codex`)를 `child_process.spawn`으로 실행하고 인증은 CLI의 구독 로그인에 맡긴다.
- API 키 기반 SDK 연동과 `*_API_KEY` 환경변수를 추가하지 않는다. `.env.example`에는 `<PROVIDER>_MODEL`(필요하면 `<PROVIDER>_MAX_TURNS`)만 둔다.
- 채팅에서 LLM은 도구 없이 쿼리 JSON 텍스트만 출력하고, 서버가 그것을 읽어 검사하고 실행한다. LLM은 DB에도 서버 엔드포인트에도 접근하지 않고 조회한 데이터 행도 받지 않는다. DB 자격증명을 LLM에 노출하는 변경은 하지 않는다.
- 새 provider 제안이 SDK나 API 키를 쓰자고 하면 구현하기 전에 반대하고 확인한다.

## Mac과 Windows

- 기존 Mac 템플릿에 Windows 분기를 넣지 않는다. Windows 지원은 `templates/windows/`에서 따로 한다. 플랫폼 가드는 폴더 단위로 하고, Windows 템플릿 안에 `process.platform === 'win32'` 분기를 넣지 않는다.
- 한 이슈에서 Mac 템플릿 수정과 Windows 템플릿 수정을 섞지 않는다. OS와 무관한 순수 로직·UI 수정을 양쪽에 반영하는 것은 예외이며, 먼저 사용자에게 확인한다. 구현 중에 다른 OS 의 같은 문제를 발견하면 고치지 않고 PR 확인에서 알린다.
- 템플릿을 한쪽 OS 것만 고치는 이슈는(테스트, CLI, 문서를 함께 고쳐도) 그 OS 의 PC 에서만 처리한다. 지금 PC 의 OS 가 다르면 이슈 본문이 허용해도 시작하거나 이어서 하기 전에(worktree 를 만들기 전에) 그 이슈만 멈추고 알리며, 알린 뒤에 사용자가 이 PC 에서 하라고 답했을 때만 한다.
- `templates/shared/all/` 의 파일은 두 OS 가 함께 쓰므로 어느 PC 에서든 고칠 수 있다. 고치면 두 OS 의 템플릿 검사(`scripts/check.sh templates`)를 돌리고, 실행해 보지 못한 OS 를 PR 에 적는다.
- Mac에서 Windows용으로 맞춘 결과를 검증됐다고 말하지 않는다. 실제 Windows 실행 없이는 검증할 수 없다.
- 새 Windows 특성을 발견하면 `docs/windows-platform-spec.md` 부록의 체크리스트 형식으로 추가한다.

## Git과 GitHub

- 커밋 작성자 이메일은 `m05214@naver.com`이다. `m05214@idstrust.com`으로는 절대 커밋하지 않는다. 커밋 전에 `git config user.email`을 확인하고, 다르면 저장소 로컬 설정만 고친다.
- GitHub 작업은 `timonPark` 계정으로 한다. `ParkJH0514`는 쓰지 않는다. 이슈 등록, push, PR, 머지 같은 쓰기 작업 전에 `gh api user --jq .login`이 `timonPark`인지 확인하고, 아니면 멈추고 알린다.
- PR 을 만들거나 PR 에 푸시한 뒤 CI(`.github/workflows/check.yml`)의 통과를 확인하고(`gh pr checks <PR 번호> --watch`) PR 확인을 받는다. 실패하면 고치고 다시 확인한다. "no checks reported" 가 나오면 잠시 뒤 다시 본다. 바뀐 파일이 워크플로의 `paths` 에 들지 않아 실행되지 않은 것이면 그렇게 말하고, 통과했다고 말하지 않는다.
- 활성 `gh` 계정과 전역 git 설정은 바꾸지 않는다. 토큰을 출력·파일·커밋에 남기지 않는다.
- **"취소"의 범위.** 사용자가 PR 흐름 뒤에 "취소해"라고 하면 공유 상태만 되돌린다(PR 닫기, 원격 브랜치 삭제, 머지 되돌리기). `branch -D`, `reset --hard`, `checkout -- .` 같은 로컬 파괴 명령은 "로컬도 지워"처럼 명시했을 때만 하고, 애매하면 먼저 확인한다. 머지가 끝난 뒤 하네스가 하는 정리는 여기에 들지 않는다.

## 소통

- 진행 메시지와 작업 보고, 이슈, PR, 커밋, 기록은 한국어로 쓴다.
- 이슈를 처리하거나 등록하는 중의 진행 메시지는(상황을 물었을 때의 답도) 첫 줄에 전체 가운데 몇 단계인지, 지금 무엇이 돌아가는지, 사용자가 할 일이 있는지(없으면 없다고)를 적고, 결과는 그 뒤에 적는다. 단계는 직접 나눠 "after 1" 같은 번호 대신 쉬운 말로 부르고, 그 일이 끝날 때까지 이름과 전체 개수를 바꾸지 않는다. 명령 사이의 짧은 알림에는 단계가 바뀔 때만 적는다. 답을 기다리며 멈출 때와 멈춰 있는 동안(상황을 물어도), 일을 마칠 때는 이 줄 대신 그때의 규칙을 따른다.
- ID, ObjectId, UUID, 해시 같은 식별자는 축약하지 않고 원본 그대로 쓴다.
- 지적받으면 짧게 인정하고 바로 고친다. 변명하지 않는다. 지적된 한 곳만 고치지 말고 같은 종류가 있는 표면 전체를 점검한다.
- 시험과 시연에 필요한 설정(`.env`, 접속 값)은 직접 하고 사용자에게 맡기지 않는다. 사용자가 알려 준 값과 이 저장소 폴더(worktree 면 원래 폴더도) 안의 시험용 값만 쓰고, 없는 비밀번호를 다른 곳에서 뒤지거나 추측하지 않는다. 그때는 흉내 DB 로 보이고 확인하지 못한 것을 알린다. 진짜 DB 가 꼭 필요할 때(`FEAT` 의 실제 확인 등)만 무엇이 필요한지 한 줄로 여쭌다.
- 시연은 화면에 입력하는 것까지 직접 해서 결과를 보인다. 사용자가 직접 해 보겠다고 하면 주소와 해 볼 것을 알려 준다. 화면을 띄울 수 없으면 사용자에게 넘기지 않고 확인하지 못했다고 알린다. PR 이 여럿이면 하나의 시연에 사용자가 답한 뒤에 다음 것을 준비한다(함께 보자고 하면 예외).
- 시연이든 확인이든 사용자에게 보이는 브라우저는 사용자가 평소 쓰는 Chrome 의 새 창이다. 임시 프로필, 자동화 옵션, 브라우저 확장은 쓰지 않고(설치도 부탁하지 않는다), 입력은 저장소 밖에 복사한 시연용 앱의 화면에 자동 입력 스크립트를 넣어 한다. 창이 맨 앞에 보이고 결과가 화면 안에 있는지 본 뒤 알린다. 가려져 있으면 한 번 앞으로 올리고, 그래도 가려지면 다른 창 위에 고정하지 않고 어디를 누르면 보이는지 알린다. 사용자에게 보이지 않는 확인은 창을 숨긴 브라우저로 해도 된다(확장은 쓰지 않는다).
- 확인하느라 띄운 창과 서버는 끝나면 바로 닫는다. 사용자에게 보이려고 띄운 것은 사용자의 다음 말이 오면 끄라는 말이 없어도 닫고, 더 보겠다고 하거나 그 화면에서 해 볼 것을 말하면 둔다.
- 이슈를 마칠 때는 끝났다는 것과 워크플로우 after 9단계가 정한 것만 알린다. PR 확인에서 알린 문제는 답이 없었어도 다시 꺼내지 않고, 최종 기록에 "여쭐 것"으로 적지 않는다.
- 환경 문제(Node 버전, 로컬 설치 등)는 프로젝트 일이 아니므로 이슈와 브랜치를 만들기 전에 먼저 구분한다.
