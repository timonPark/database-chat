#!/usr/bin/env bash
# 세션의 Bash 명령에서 gh 와 git push 가 활성 계정과 상관없이 timonPark 로 실행되게 한다.
# 토큰 값이 아니라 토큰을 얻는 명령을 적으므로 파일에 토큰이 남지 않는다.
# timonPark 로그인이 없으면 GH_TOKEN 을 건드리지 않아 그 사람의 계정이 그대로 쓰인다.
[ -n "${CLAUDE_ENV_FILE:-}" ] || exit 0
cat >>"$CLAUDE_ENV_FILE" <<'ENV'
if _t="$(gh auth token --user timonPark 2>/dev/null)" && [ -n "$_t" ]; then export GH_TOKEN="$_t"; fi; unset _t
ENV
