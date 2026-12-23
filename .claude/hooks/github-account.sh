#!/usr/bin/env bash
# 세션의 gh 와 git push 가 활성 계정과 상관없이 timonPark 로 실행되게 한다.
# gh 는 bin/gh 를 거치고, git 은 github.com 인증을 bin/gh 에 맡긴다. 전역 설정은 바꾸지 않는다.
# timonPark 로그인이 없으면 아무것도 하지 않는다.
[ -n "${CLAUDE_ENV_FILE:-}" ] || exit 0
gh auth token --user timonPark >/dev/null 2>&1 || exit 0
bin_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/bin"
# 이슈 worktree 는 이슈가 끝나면 지워지므로, 원래 폴더(첫 worktree)에 스크립트가 있으면 그것을 쓴다.
main_dir="$(git -C "$bin_dir" worktree list --porcelain 2>/dev/null | sed -n '1s/^worktree //p')"
[ -x "$main_dir/.claude/hooks/bin/gh" ] && bin_dir="$main_dir/.claude/hooks/bin"
grep -qsF "$bin_dir" "$CLAUDE_ENV_FILE" && exit 0
# 빈 helper 는 앞서 설정된 자격 증명 도우미를 비운다 (gitcredentials 의 규칙).
cat >>"$CLAUDE_ENV_FILE" <<ENV
export PATH="$bin_dir:\$PATH"
export GIT_CONFIG_COUNT=2
export GIT_CONFIG_KEY_0=credential.https://github.com.helper GIT_CONFIG_VALUE_0=
export GIT_CONFIG_KEY_1=credential.https://github.com.helper GIT_CONFIG_VALUE_1='!"$bin_dir/gh" auth git-credential'
ENV
