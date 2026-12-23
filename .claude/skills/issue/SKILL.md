---
name: issue
description: GitHub 이슈 하나를 이슈 처리 워크플로우(before → 분기 → after)로 처리한다. 사용법 /issue <이슈 번호>
disable-model-invocation: true
allowed-tools: Bash(git fetch *) Bash(git worktree add *) Bash(git worktree list *) Bash(git worktree remove ../*) Bash(git switch -c *) Bash(git switch --detach *) Bash(git switch issue/*) Bash(git switch explore/*) Bash(git branch --show-current) Bash(git branch -a) Bash(git branch -D issue/*) Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git ls-tree *) Bash(git show *) Bash(git add *) Bash(git commit *) Bash(git push -u origin issue/*) Bash(git push -u origin explore/*) Bash(git push origin issue/*) Bash(git push origin explore/*) Bash(git push origin HEAD:*) Bash(git push origin --delete issue/*) Bash(git pull *) Bash(git merge *) Bash(gh issue view *) Bash(gh issue list *) Bash(gh issue edit *) Bash(gh issue close *) Bash(gh pr create *) Bash(gh pr view *) Bash(gh pr edit *) Bash(gh pr merge * --squash) Bash(gh pr merge * --squash -R *) Bash(gh repo view *) Bash(scripts/work_history.sh *) Bash(scripts/project-status.sh *)
---

첫 번째 인자로 받은 이슈 번호를 이슈 처리 워크플로우로 처리한다. 인자가 없으면 번호를 여쭌다. 번호 뒤의 글은 이슈가 기다리고 있는 멈춘 지점에 대한 사용자의 답이다 (피드백, 질문의 답, merge 승인). 번호 뒤에 글이 없으면 답이 없는 것이고, 승인으로 보지 않는다.

1. `docs/issue-workflow/README.md` 와 `work_history/README.md` 를 읽는다.
2. 워크플로우 문서의 "전체에 걸리는 규칙" 중 "이어서 하기" 순서대로 이 이슈의 먼저 한 작업을 찾고, 처음 맞는 것에서 멈춘다. 이 폴더의 `work_history/` 만 보지 않는다: merge 전에는 기록이 이슈의 worktree 에만 있다.
   - 기록이 있는 worktree: 들어가서 기록의 마지막 이력과 중단 표를 읽고, 재개 시간을 채운 뒤 번호 뒤의 답을 가지고 멈춘 단계부터 잇는다. 승인을 기다리는 중(되돌릴 수 없는 동작 전, PR 확인)인데 답이 없으면 재개 시간을 채우지 않는다: 멈춰 있고 무엇을 기다리는지 알린다. PR 확인에서는 after 4단계대로 PR 의 상태를 먼저 본다.
   - `origin/<기본 브랜치>` 의 기록: 이미 처리한 이슈("완료 시간" 칸이 참. after 7~9단계 중 남은 것만 한다)이거나 worktree 가 없는 것(비어 있음)이다. 어느 쪽인지 알리고 멈춘다.
   - 이슈의 브랜치: worktree 가 있으면 기록이 있는 브랜치로 바꾸고 잇는다. 없으면 worktree 가 없다고 알리고 멈춘다.
   - 어디에도 기록이 없음: worktree 가 있으면 그 안에서 before 4단계부터, 없으면 before 1단계부터 시작한다.
3. 워크플로우 문서의 순서대로 진행한다. 각 단계의 "끝난 상태"가 되면 이력을 덧붙이고 다음 단계로 간다.
4. 문서가 정한 멈추는 지점에서는 중단 표를 적고, 무엇을 기다리는지 한 줄로 알린 뒤 멈춘다. 답은 `/issue <번호> <답>` 으로 달라고 한다: 이 스킬의 `allowed-tools` 는 사용자의 다음 메시지까지만 유효하므로, 그냥 답하면 이후의 커밋, merge, 정리에서 권한을 묻는다.
