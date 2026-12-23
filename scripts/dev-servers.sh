#!/usr/bin/env bash
# 이 worktree 의 Mac 템플릿으로 만든 채팅 화면을 띄우고 끈다. 본체는 dev-servers.mjs.
# 사용: scripts/dev-servers.sh start <llm>-<db>
#       scripts/dev-servers.sh stop
exec node "$(dirname "${BASH_SOURCE[0]}")/dev-servers.mjs" "$@"
