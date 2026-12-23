---
name: issue-new
description: 상황 설명이나 마크다운 파일을 에픽 하나와 하위 이슈들로 GitHub 에 등록한다. 사용법 /issue-new <상황 또는 파일 경로>
disable-model-invocation: true
allowed-tools: Bash(git fetch origin) Bash(git worktree list) Bash(git worktree add --track -B registration/doc-changes ../*-registration origin/*) Bash(git worktree remove ../*-registration) Bash(git -C ../*-registration add -A) Bash(git -C ../*-registration status --short) Bash(git -C ../*-registration diff --cached) Bash(git -C ../*-registration commit *) Bash(git -c push.default=upstream push origin registration/doc-changes) Bash(git -C ../*-registration pull --rebase) Bash(git -C ../*-registration -c core.editor=true rebase --continue) Bash(git branch --show-current) Bash(git status --short) Bash(git pull --ff-only) Bash(gh issue view *) Bash(gh issue list *) Bash(gh issue create *) Bash(gh issue edit *) Bash(gh label list *) Bash(gh label create *) Bash(gh repo view *) Bash(scripts/project-status.sh *) Bash(scripts/issue-graph.sh *) Bash(open */issue-graph-*) Bash(xdg-open */issue-graph-*)
---

인자로 받은 상황 설명 또는 마크다운 파일을 에픽과 하위 이슈로 등록한다. 인자가 없으면 지금까지의 대화를 입력으로 쓴다. 인자가 `publish` 이면 처음부터 다시 하지 않고, 이 대화에서 사용자가 확인한 초안을 발행한다 (문서의 "발행" 절부터). 인자가 `order <답>` 이면 10단계의 순서 확인을 그 답으로 이어 간다 (막는 관계를 고치고 다시 그려 열거나, 사용자가 확인했으면 알린다). 다시 발행하지 않는다.

1. `docs/issue-workflow/registration.md` 를 읽는다.
2. 그 문서의 순서대로 진행한다. 각 단계의 "끝난 상태"가 되면 다음 단계로 간다.
3. 5단계에서 하위 이슈가 둘 이상이면 본문을 쓰기 전에 목록을 보여 주고 멈춘다. 7단계에서 에픽 요약과 하위 이슈 목록을 보여 주고 다시 멈추며, 등록해도 되면 `/issue-new publish` 로 답해 달라고 한다: 이 스킬의 `allowed-tools` 는 사용자의 다음 메시지까지만 유효하므로, 그냥 답한 뒤에 발행하면 명령마다 권한을 묻는다. 사용자가 등록해도 된다고 한 뒤에 발행한다. 10단계에서 하위 이슈가 둘 이상이면 순서 그림을 브라우저로 열고 경로를 알리고 멈추며, 순서를 확인하거나 바꾸려면 `/issue-new order <답>` 으로 답해 달라고 한다.
4. 입력이 사용자가 이미 받아들인 회고 제안이면 5, 7, 10단계에서 멈추지 않고 문서의 "회고 제안"대로 한다. 이 등록이 문서를 바꿨으면 7단계에서는 멈추고, 사용자의 것인 질문은 그대로 여쭙고 기다린다.
