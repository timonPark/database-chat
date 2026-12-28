# #401 CLAUDE.md 와 Windows 규격 문서에 저장소 이름과 터미널 창을 찾는 방법 적기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/401 |
| 브랜치 | issue/401-repo-name-window |
| 이슈 카테고리 | DOCS |
| 시작 시간 | 2026-12-28 13:23 |
| 완료 시간 | 2026-12-28 13:32 |
| PR | https://github.com/timonPark/database-chat/pull/402 |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-28 13:28 | PR 확인 대기 | 2026-12-28 13:31 |

## 이력

### 2026-12-28 13:23 before 1. 이슈 식별자 받기

#401. 사용자: "회고 적절한 건은 이슈로 등록하시고 바로 작업진행해주세요". #392 의 회고 제안 2건을 에픽 #400 과 이 이슈로 등록하고 이어서 시작했다.

### 2026-12-28 13:23 before 2. 이슈 읽기

라벨 `DOCS`, `platform:windows`. 막는 이슈 없음, 댓글 없음, 마일스톤 없음. 에픽 #400. 회고에서 나온 이슈다.

### 2026-12-28 13:23 before 3. 브랜치 생성

`origin/main`(7a8fa859301d55a50b0202e4d45673c4e09cc075)에서 `issue/401-repo-name-window` 와 worktree `../database-chat-401-repo-name-window` 를 만들었다. 원래 폴더는 `C:/Project/database-chat`.

### 2026-12-28 13:23 before 4. worktree 로 들어가기

준비 명령(`npm ci` 와 옛 기록 복사)이 성공했고 `git status --short` 에 아무것도 없다.

### 2026-12-28 13:23 before 5. 이슈 기록 생성 · 진행 표시

이 기록을 만들었다. 이슈 주소는 `gh issue view 401 --json url` 의 값을 썼다. GitHub 프로젝트는 쓰지 않는다.

### 2026-12-28 13:23 before 6. 브레인스토밍

되짚기: 이슈 주소를 짐작해 적는 일과 시연 터미널 창을 찾지 못하는 일이 되풀이된다. 늘 읽는 문서와 Windows 규격 문서에 답을 적는다. 화면은 바뀌지 않는다.

- 만들 것: `CLAUDE.md` "Git과 GitHub" 절에 저장소 이름 한 줄, `docs/windows-platform-spec.md` 12절 "검증 방법"의 `.bat` 부르는 줄 뒤에 창을 찾는 방법 한 항목. 내놓는 것 없음.
- 만들지 않을 것: 시연 창을 띄우는 스크립트, 시연 창을 두는 시간, 앞선 기록의 틀린 주소.
- 완료 기준: 이슈의 여섯 가지 그대로.
- 확인 수단: 창 찾기는 이 PC 에서 `npm` 을 돌리는 터미널 창으로 세 방법(창 핸들, 제목, 자식 프로세스)을 견준다. 문구는 독립 검토의 1부에서 네 상황으로 확인한다. 줄 수는 `wc -l`, 바뀐 파일은 `git diff --stat`.
- 이슈 카테고리: `DOCS`. 문서만 바꾼다.

어긋남: "가려진 창 규칙"은 `CLAUDE.md` "소통"의 브라우저 시연 줄에 있다. 터미널에도 같은 규칙을 쓴다고 가리키면 된다. 여쭐 것은 없다.

### 2026-12-28 13:23 before 7. 이슈 카테고리 확정

`DOCS`. 이슈에 붙은 라벨과 같다.

### 2026-12-28 13:23 before 8. 과거 기록 확인

- `0392-keep-schema-files.md`: 제안이 나온 기록. 창을 찾은 방법이 있다.
- `0369-next-steps-env-order.md`: 같은 원인으로 창을 두 번 찾지 못했다(실수 문제집 120번).
- `0395-bat-from-agent-shell.md`: 같은 절에 `.bat` 부르는 줄을 더했다. 적기 전에 셸에서 네 방법을 견준 절차를 따른다.
- `0378-mssql-ip-host.md`, `0076-windows-docs.md`, `0072-windows-cli-lookup.md`: 이슈 주소의 저장소 이름을 틀렸다.

### 2026-12-28 13:23 before 9. 플랜 작성

1. 이 PC 에서 `npm` 을 돌리는 터미널 창을 띄워 세 방법을 견준다 → 창 핸들과 제목은 실패하고 자식 프로세스는 찾는지 출력으로 본다. 창은 바로 닫는다.
2. 두 문서를 고친다 → `git diff` 로 두 파일만 바뀌었는지, `wc -l` 로 200줄 이하인지 본다.
3. `scripts/check.sh`, `scripts/check.sh templates` → 통과.
4. 독립 검토 → 네 상황의 답과 지적.

### 2026-12-28 13:25 DOCS 1. 문서 작성

2026-12-28, Windows 11 에서 `npm run schema` 를 돌리는 터미널 창을 `conhost.exe` 로 띄워 견줬다. node 가 `npm` 을 부르는 창과 `cmd` 가 부르는 창 두 가지다.

| 찾는 법 | 결과(두 창 모두) |
|---|---|
| conhost 의 `MainWindowHandle` | 0 |
| 띄울 때 정한 창 제목 | 0개. 제목이 `npm run schema` 로 바뀌었다 |
| `EnumWindows` 에서 PID 가 conhost 인 창 | 0개 |
| `EnumWindows` 에서 PID 가 자식 프로세스인 창 | 1개 |
| 자식 프로세스의 `MainWindowHandle` | 0 이 아니다 |

이슈의 문구는 `EnumWindows` 로 찾으라고 했지만, 자식 프로세스의 `MainWindowHandle` 이면 되므로 더 단순한 쪽으로 적었다. 적은 방법 그대로 다시 띄워 창이 맨 앞에 온 것을 봤다(`front=True`). 띄운 창은 모두 스스로 닫혔다. 다른 창에 가려져 올라오지 않는 경우는 만들어 보지 않았다.

`CLAUDE.md` 와 `docs/windows-platform-spec.md` 에 한 줄씩 더했다. `CLAUDE.md` 와 `CLAUDE-snippet.md` 는 합쳐 165줄이다. `scripts/check.sh` 통과(Windows 라 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 는 달라진 템플릿이 없어 돌린 것이 없다.

### 2026-12-28 13:27 after 1. 테스트·검사와 검토

검토: 새 서브에이전트(Claude Opus 5.6, claude-opus-5-6), 커밋 ec475fd0c9ce53d51f938d769433b54738397e3a, 약 1분 38초. 네 상황의 답은 이슈의 "확인 방법"과 같았고, 3번에서 `<명령>` 에 `npm` 을 바로 넣어도 되는지 짐작해야 했다. 지적 4건: 중간 1, 낮음 3.

| 지적한 도구 | 곳 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| 서브에이전트 | `docs/windows-platform-spec.md:333` | `conhost.exe npm run schema` 로 읽히는데 그러면 시작되지 않는다 | 적합, 반영 | `conhost.exe --headless npm --version` 은 종료 코드 0x80070002, `cmd /c` 를 거치면 0 이다. `conhost.exe cmd /c npm run schema` 로 적고 이유를 더했다 |
| 서브에이전트 | `CLAUDE.md:76` | `--json url` 의 출력은 JSON 이라 그대로 옮길 수 없다 | 적합, 반영 | `{"url":"..."}` 가 나온다. `--jq .url` 을 붙이면 주소만 나온다 |
| 서브에이전트 | `docs/windows-platform-spec.md:333` | 항상 위로 고정된 창이 덮으면 `GetForegroundWindow` 가 맞아도 보이지 않을 수 있다 | 사실로 보임, 반영하지 않음 | 만들어 보지 않았고 겪은 일도 없다. PR 확인에서 알린다 |
| 서브에이전트 | 이 기록의 before 1~9 | 시각이 모두 13:23 이다 | 적합, 반영하지 않음 | 1~5 는 기록이 5단계에서 생겨 함께 적히지만 6~9 는 몰아 적은 것이다. 지난 시각은 고치지 않고 회고에서 다룬다 |

다시 돌린 것(2026-12-28): 고친 문구 그대로 `conhost.exe cmd /c npm run schema` 를 띄워 자식의 `MainWindowHandle` 로 창을 찾았고 맨 앞에 왔다(`front=True`). 창은 스스로 닫혔다. `scripts/check.sh` 통과(Windows 라 첫 질문과 실행 권한은 확인하지 못함), `scripts/check.sh templates` 는 달라진 템플릿이 없다. 합쳐 165줄이다.

### 2026-12-28 13:28 after 1. 테스트·검사와 검토

뒤에 바뀐 것의 확인: 새 서브에이전트(Claude Opus 5.6, claude-opus-5-6), 커밋 1fa7bb35150addc6131239550748d882af7b95fb, 약 35초. 지적 없음. 보이는 창이 필요한 결과는 기록으로만 봤다고 했다.

### 2026-12-28 13:28 after 2. 커밋 · 푸시 · PR

푸시하고 PR 을 만들었다: https://github.com/timonPark/database-chat/pull/402 (`risk:low`). `origin/main` 에 새로 들어온 것은 없었다.

### 2026-12-28 13:28 after 3. PR 확인

- CI: 실행되지 않았다. 바뀐 파일이 `check.yml` 의 `paths` 에 들지 않는다.
- 화면 변경 없음. 시연하지 않는다.
- PR 확인에서 알릴 것: 반영하지 않은 지적 1건(항상 위로 고정된 창이 덮는 경우). 부적절.

### 2026-12-28 13:32 after 4. 추가 작업 또는 머지

- 사용자: "지금 무슨상황이에요?"(after 1 의 검토를 기다리는 동안) → 단계와 상태를 답했다.
- 사용자: "머지할께요" → 승인으로 읽었다. PR 은 `OPEN`, 리뷰와 댓글 0개다.

### 2026-12-28 13:32 after 5. 회고

겪은 일:
- 중단: after 3 의 PR 확인 대기: 올리지 않음, 정해진 멈춤
- 사용자: "지금 무슨상황이에요?": 올리지 않음, 회고 이슈. 앞 메시지의 첫 줄에 단계와 할 일이 있었고 물었을 때 바로 답했다
- 반영하지 않은 검토 지적(항상 위로 고정된 창이 덮는 경우): PR 확인에서 알림
- 문서에 `conhost.exe <명령>` 이라고 적으면서 `npm` 을 바로 주는 형태는 돌려 보지 않았고, 시작되지 않는 것을 검토가 찾음: 이 이슈에서 고침, 실수 문제집 항목 161 (찾은 항목: 비슷한 것으로 156, 160)
- `--json url` 의 출력이 주소만이 아닌 것을 보지 않고 "그대로 옮긴다"고 적음: 이 이슈에서 고침, 실수 문제집 항목 161
- before 8 과 9 의 기록을 한 명령으로 적음: 실수 문제집 항목 162 (찾은 항목: 152, 158)
- 이슈의 문구보다 단순한 방법(자식 프로세스의 `MainWindowHandle`)이 있었음: 이 이슈에서 고침
- 고쳐서 다시 돌린 명령: 없음

제안: 없음 (회고 이슈)

올리지 않는 것:
- 사용자가 상황을 물은 일: 회고 이슈. 물은 때는 검토를 기다리던 1~2분이었다

### 2026-12-28 13:32 after 6. 최종 기록

결과: `CLAUDE.md` 에 저장소 이름과 주소를 옮기는 방법을, `docs/windows-platform-spec.md` 에 시연하는 터미널 창을 찾아 맨 앞인지 확인하는 방법을 적었다. PR #402 를 `main` 에 스쿼시 머지했다(2c11c8aa9ad70f91df3381bc5fc67a4cf0928e70).
