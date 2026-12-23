# 이슈 처리 워크플로우 그림

[이슈 처리 워크플로우](../issue-workflow/README.md)를 그림으로 옮긴 것이다. 글과 그림이 어긋나면 글을 따른다.

노란 칸은 사용자를 기다리며 멈추는 곳이다. before 3단계부터 after 8단계까지는 모두 이슈의 worktree 안에서 한다.

## 전체 흐름

```mermaid
flowchart TD
  START(["/issue 번호"]) --> B1

  subgraph BEFORE["before (공통)"]
    B1["1. 이슈 식별자 받기"] --> B2["2. 이슈 읽기"]
    B2 --> B3["3. 브랜치 생성<br/>저장소 옆 worktree 에"] --> B4["4. worktree 로 들어가기<br/>worktree 준비 명령 실행"] --> B5["5. 기록 생성 · 진행 표시"]
    B5 --> B6["6. 브레인스토밍<br/>용어집 · 결정 기록과 함께"] --> B7["7. 카테고리 확정"] --> B8["8. 과거 기록 확인"] --> B9["9. 플랜 작성"]
  end

  B2 -. "에픽 · 막는 이슈가 열림 · 관문에 걸림" .-> HALT(["멈추고 알림"])
  B3 -. "worktree 폴더를 다른 것이 쓰는 중" .-> HALT
  B4 -. "준비 실패 · git status 에 파일이 남음" .-> HALT
  B6 -. "사용자만 정할 것 · 화면의 어색한 곳<br/>결정 기록과 어긋남" .-> ASK{{"답 대기"}}
  ASK --> B6
  B6 -. "다른 곳의 같은 문제:<br/>크거나 다른 파일" .-> ASK
  B6 -. "새 용어 · 되돌리기 어려운 결정" .-> WRITE["용어집 항목 · 결정 기록<br/>이 이슈의 변경에"]

  B9 --> CAT{"공통코드"}
  CAT -->|FEAT| FEAT["TDD → 검사 → 실제 확인"]
  FEAT -. "되돌릴 수 없는 동작" .-> REALW{{"실제 환경 전 확인 대기"}}
  REALW --> FEAT
  CAT -->|FIX| FIXW{{"버그 재현 대기<br/>(테스트로 재현하면 건너뜀)"}} --> FIX["수정 → 검사"]
  CAT -->|REFACTOR| REF["테스트 결과 기록 → 리팩토링<br/>→ 검사, 전 결과와 비교"]
  REF -. "시작 전에 이미 실패하는 테스트 · 검사" .-> HALT
  CAT -->|DATA| DATA["데이터패치"] --> DATAW{{"완료 확인 대기"}}
  DATA -. "되돌릴 수 없는 동작" .-> DREALW{{"실제 환경 전 확인 대기"}}
  DREALW --> DATA
  CAT -->|DOCS| DOCS["문서 작성"]
  CAT -->|CHORE| CHORE["환경설정"]
  CHORE -->|사용자가 한 일 있음| CHOREW{{"완료 확인 대기"}}
  CAT -->|RESEARCH| RES["조사 · 탐색"] --> RESW{{"완료 확인 대기"}}
  CAT -. "FEAT · FIX · REFACTOR 에 수치 목표" .-> MEASURE["잴 방법 만들기 → 이전 값 기록<br/>절을 마치면 같은 방법으로 이후 값"]
  RES -. "탐색" .-> EXPL(["explore 브랜치에 남김<br/>PR · 머지 · 삭제 안 함"])

  FEAT & FIX & REF & DATAW & DOCS & CHOREW & RESW --> A1
  CHORE -->|사용자가 한 일 없음| A1

  subgraph AFTER["after (공통)"]
    A1["1. 테스트·검사 (REFACTOR: 전 결과와 비교)<br/>끝난 변경의 독립 검토<br/>→ 검증 → 반영 → 뒤에 바뀐 것의 확인"] --> A2["2. 커밋 · 푸시 · PR"] --> A3{{"3. PR 확인 대기"}}
    A3 -->|분명한 승인| A4["4. 머지"] --> A5["5. 회고"] --> A6["6. 최종 기록"]
    A6 --> A7["7. 이슈 닫기 · 완료 표시"] --> A8["8. 원래 폴더로"] --> A9["9. worktree · 브랜치 삭제"]
  end
  A3 -->|수정 요청| A1
  A3 -->|"답 없음 · 질문"| A3
  A3 -. "GitHub 에서 이미 머지됨" .-> A5
  A4 -. "CONFLICTING" .-> CONFLICT["기본 브랜치를 merge<br/>해결 · 기록과 PR 에 적기"] --> A1
  A1 -. "결정 기록을 더한 이슈" .-> NUM["기본 브랜치와 번호가 겹치는지 확인<br/>겹치면 바꿈 (머지 전에 한 번 더)"]
  A5 -. "에이전트의 실수가 있었음" .-> MISTAKES["실수 문제집에 쌓기<br/>work_history/mistakes.md"]

  A5 -. "제안" .-> REFUTE["새 서브에이전트가 반박해 본다<br/>버틴 것만 적절로 보인다"]
  A5 -. "회고에서 나온 이슈" .-> NOPROP["제안을 내지 않음<br/>이슈에서 고침, 또는 올리지 않는 것"]

  A9 --> FINISH(["끝: 회고 제안 · 탐색의 제안 목록 · 닫을 수 있는 마일스톤 알림"])
  A7 -. "마일스톤의 마지막 이슈" .-> STRUCT(["구조 점검"])

  classDef wait fill:#fff3cd,stroke:#d39e00,color:#5c4400
  class ASK,FIXW,DATAW,CHOREW,RESW,REALW,DREALW,A3 wait
```

마일스톤의 마지막 이슈를 닫으면 구조 점검을 함께 돌린다. 그 흐름은 [structure-review.md](structure-review.md) 에 있다.

## 멈췄다 다시 시작할 때

```mermaid
flowchart LR
  CALL(["/issue 번호"]) --> TREE{"1. 이 이슈의 worktree 에<br/>기록이 있는가"}
  TREE -->|있음| RESUME["중단 표에 재개 시간을 적고<br/>마지막 이력의 다음 단계부터<br/>(승인을 기다리는데 답이 없으면 멈춰 있음)"]
  TREE -->|없음| MERGED{"2. origin 의 기본 브랜치에<br/>기록이 있는가"}
  MERGED -->|"있음, 완료 시간 칸이 참"| DONE(["이미 처리했다고 알림<br/>after 7~9단계 중 남은 것만"])
  MERGED -->|"있음, 완료 시간 칸이 빔"| MISSING(["worktree 가 없다고 알림"])
  MERGED -->|없음| BRANCH{"3. 이 이슈의 issue · explore<br/>브랜치가 있는가"}
  BRANCH -->|"기록이 있고 worktree 도 있음"| SWITCH["worktree 에서 그 브랜치로 바꿈"] --> RESUME
  BRANCH -->|"worktree 가 없음"| MISSING
  BRANCH -->|"브랜치가 없거나 기록이 없음"| NONE{"4. worktree 가 있는가"}
  NONE -->|있음| SETUP["before 4단계부터"]
  NONE -->|없음| NEW["before 1단계부터"]
```

## 독립 검토 (모든 카테고리, after 1단계)

```mermaid
flowchart LR
  DIFF["끝나서 커밋한 변경<br/>이슈의 모든 브랜치"] --> R1["Claude Code<br/>새 서브에이전트"]
  DIFF --> R2["설정에 더한<br/>리뷰 도구"]
  R1 & R2 --> VERIFY{"지적마다 검증<br/>사실인가 · 범위 안인가 · 문서에 맞는가"}
  VERIFY -->|적합| APPLY["반영"]
  VERIFY -->|부적합| SKIP["이유를 기록"]
  VERIFY -->|"사실, 범위 밖"| SMALL{"작고, 이 이슈가<br/>고치는 파일인가"}
  SMALL -->|예| APPLY
  SMALL -->|아니요| SHOW["PR 확인에서 알림 (after 3단계)"]
  APPLY --> LATER{"뒤에 바뀐 것의 확인<br/>새 서브에이전트 하나"}
  LATER -->|"적합한 지적, 첫 번째"| APPLY
  LATER -->|"두 번째 확인 뒤에 남은 지적"| SHOW
  LATER -->|없음| PR(["PR"])
```

리뷰 도구가 둘 이상이면 서로의 결과를 모르는 채로 동시에 돌린다. 수정 요청이나 머지 충돌 뒤에는 뒤에 바뀐 것의 확인만 한다.

## GitHub 프로젝트의 상태

```mermaid
stateDiagram-v2
  state "In Progress" as InProgress
  [*] --> Todo: 등록 9단계 · 시작일과 마감일
  Todo --> InProgress: before 5단계 · 실제 시작일
  InProgress --> Done: after 7단계 · 실제 완료일
  Done --> [*]
```

사용자를 기다리며 멈춘 동안에도 상태는 In Progress 그대로다. 멈춘 사유와 시간은 `work_history` 의 중단 표에 있다.
