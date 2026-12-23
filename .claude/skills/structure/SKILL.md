---
name: structure
description: 코드 전체를 훑어 깊게 만들 후보를 찾아 추천과 함께 보고서로 보여 주는 구조 점검을 한다. 사용법 /structure, 멈춘 곳에 답할 때는 /structure <답>
disable-model-invocation: true
allowed-tools: Bash(git fetch origin) Bash(git worktree list) Bash(git worktree add --track -B registration/doc-changes ../*-registration origin/*) Bash(git worktree remove ../*-registration) Bash(git -C ../*-registration add -A) Bash(git -C ../*-registration status --short) Bash(git -C ../*-registration diff --cached) Bash(git -C ../*-registration commit *) Bash(git -c push.default=upstream push origin registration/doc-changes) Bash(git -C ../*-registration pull --rebase) Bash(git -C ../*-registration -c core.editor=true rebase --continue) Bash(git branch --show-current) Bash(git status --short) Bash(git pull --ff-only)
---

구조 점검 프로세스를 돌린다. 코드는 고치지 않는다. 명령 뒤의 글은 이 대화의 점검이 멈춰 기다리는 곳에 대한 사용자의 답이다. 처음부터 다시 하지 않고 거기서 이어 간다.

1. `docs/issue-workflow/structure-review.md` 를 읽는다.
2. 그 문서의 순서대로 진행한다. 각 단계의 "끝난 상태"가 되면 다음 단계로 간다.
3. 4단계에서 보고서와 내 추천을 보여 주고, 5단계에서 멈춰 사용자가 추천을 받아들이거나 바꾸기를 기다린다. 답은 `/structure <답>` 으로 해 달라고 한다. 이 스킬의 `allowed-tools` 는 사용자의 다음 메시지까지만 이어지므로, 그냥 답하면 기록해 둔 거절을 커밋하는 명령마다 권한을 묻는다.
4. 하기로 한 후보는 6단계에서 모양을 대화로 정하고, 7단계에서 이슈 등록(`docs/issue-workflow/registration.md`)으로 넘긴다.
