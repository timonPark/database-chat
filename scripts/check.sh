#!/usr/bin/env bash
# 작업이 끝났다고 말하기 전에 돌리는 검사. 성공하면 0, 실패하면 0 이 아닌 코드로 끝난다.
#   scripts/check.sh             CLI 를 빌드하고, 실행 권한과 시작 화면을 확인한다 (Windows 에서는 시작 화면의 이름만)
#   scripts/check.sh templates   origin/main 과 달라진 템플릿의 타입을 검사한다 (npm 에서 패키지를 받는다).
#                                공유 파일(templates/shared)이 달라졌으면 그것을 쓰는 템플릿을 모두 검사한다
# 시작 화면을 기다리는 시간은 CHECK_TIMEOUT(초, 기본 20)으로 바꾼다.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

fail() { echo "실패: $1" >&2; exit 1; }

on_windows() { case $(uname -s) in MINGW* | MSYS*) true ;; *) false ;; esac; }

# macOS 에는 timeout 명령이 없고, Windows 에서는 perl 의 alarm 이 셔뱅으로 띄운 node 를 끊지 못한다
with_time_limit() {
  if on_windows; then
    timeout "${CHECK_TIMEOUT:-20}" "$@"
  else
    perl -e 'alarm shift; exec @ARGV' "${CHECK_TIMEOUT:-20}" "$@"
  fi
}

# 이름을 묻는 첫 질문에서 입력이 끝나므로 프로젝트를 만들지 않는다.
# /dev/null 을 주면 TTY 오류로 끝나서 빈 파이프를 쓴다. 오류 문구의 경로에도 이름이 나올 수 있어 표준 출력만 본다.
start_screen() { : | (cd "$WORK" && with_time_limit "$1/dist/index.js"); }

# Windows 에서는 표준 입력이 파이프이면 정상인 CLI 도 첫 질문에서 이 오류로 끝난다 (docs/windows-platform-spec.md 11절).
# 다른 오류가 함께 나왔으면 정상이 아니다
ended_by_windows_pipe() {
  on_windows && [ "$1" -eq 1 ] && [ "$(grep -c . "$2")" -eq 1 ] && grep -q "uv_tty_init returned EBADF" "$2"
}

check_cli() {
  # 남아 있는 파일을 tsc 가 덮어쓰면 예전 실행 권한이 남아, 권한을 주지 않는 빌드도 통과한다
  rm -f dist/index.js
  npm run build || fail "CLI 빌드"
  [ -x dist/index.js ] || fail "dist/index.js 에 실행 권한이 없습니다"
  local screen status=0 passed="실행 권한, 시작 화면"
  screen=$(start_screen "$PWD" 2>"$WORK/start-screen-error") || status=$?
  cat "$WORK/start-screen-error" >&2
  [ "$status" -eq 0 ] || ended_by_windows_pipe "$status" "$WORK/start-screen-error" ||
    fail "시작 화면을 띄우다 오류나 시간 초과로 끝났습니다"
  [[ $screen == *create-database-chat* ]] || fail "시작 화면에 create-database-chat 이 없습니다"
  if on_windows; then passed="시작 화면의 이름 (Windows 라서 첫 질문과 실행 권한은 확인하지 못했습니다)"; fi
  echo "통과: CLI 빌드, $passed"
}

# 이름이 바뀐 파일은 옮기기 전 템플릿도 달라진 것이므로 --no-renames 로 둘 다 센다
changed_template_files() {
  git -c core.quotePath=false diff --name-only --no-renames --merge-base origin/main -- 'templates/*/*/*'
  git -c core.quotePath=false ls-files --others --exclude-standard -- 'templates/*/*/*'
}

# 지운 템플릿에는 git 이 무시하는 node_modules 만 남을 수 있다
existing_templates() {
  local template
  while read -r template; do
    if ls -A "$template" 2>/dev/null | grep -v '^node_modules$' >/dev/null; then echo "$template"; fi
  done
}

# 템플릿의 tsconfig 에 없는 파일(Windows 의 scripts/generate-erd.ts 등)도 달라졌으면 함께 검사한다. 공유 파일도 같다.
# files 는 물려받은 include 에 더해진다.
write_check_config() {
  local template=$1 file name files='"server.ts"'
  while read -r file; do
    case $file in
      "$template"/*.ts) name=${file#"$template"/} ;;
      templates/shared/*.ts) name=${file#templates/shared/*/*/} ;;
      *) continue ;;
    esac
    if [ -f "$WORK/$template/$name" ]; then files+=", \"$name\""; fi
  done <"$WORK/changed-files"
  echo "{\"extends\": \"./tsconfig.json\", \"files\": [$files]}" >"$WORK/$template/tsconfig.check.json"
}

# 외부 패키지에 타입 선언이 없다는 오류(TS7016)는 이미 있는 문제라 세기만 한다
judge_types() {
  local template=$1 status=$2 log=$3 missing="error TS7016: .* module '[^./]" errors
  errors=$(grep 'error TS' "$log" | grep -v "$missing" || true)
  if [ -n "$errors" ] || { [ "$status" -ne 0 ] && ! grep -q "$missing" "$log"; }; then
    cat "$log"
    fail "$template 타입 검사"
  fi
  echo "타입 검사 통과: $template (타입 선언이 없는 패키지 오류(TS7016) $(grep -c "$missing" "$log" || true)건)"
}

check_template() {
  local template=$1 copy="$WORK/$1" status=0
  mkdir -p "$copy"
  node scripts/compose-template.mjs "${template#templates/}" "$copy" || fail "$template 합치기"
  (cd "$copy" && npm install --ignore-scripts --no-package-lock --no-audit --no-fund) >"$copy.log" 2>&1 ||
    { cat "$copy.log"; fail "$template 패키지 설치"; }
  write_check_config "$template"
  (cd "$copy" && ./node_modules/.bin/tsc -p tsconfig.check.json --noEmit --pretty false) >"$copy.log" 2>&1 || status=$?
  judge_types "$template" "$status" "$copy.log"
}

check_templates() {
  git rev-parse -q --verify origin/main >/dev/null || fail "비교할 origin/main 이 없습니다 (git fetch origin)"
  changed_template_files >"$WORK/changed-files" || fail "origin/main 과 비교"
  node scripts/compose-template.mjs --users <"$WORK/changed-files" >"$WORK/template-users" || fail "달라진 템플릿 찾기"
  existing_templates <"$WORK/template-users" >"$WORK/changed-templates"
  if [ ! -s "$WORK/changed-templates" ]; then
    echo "통과: 달라진 템플릿이 없습니다"
    return
  fi
  export WORK
  export -f fail check_template judge_types write_check_config
  xargs -P 4 -n 1 bash -c 'set -euo pipefail; check_template "$1"' _ <"$WORK/changed-templates" ||
    fail "타입 검사를 통과하지 못한 템플릿이 있습니다"
}

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

case "$#:${1:-}" in
  0:) check_cli ;;
  1:templates) check_templates ;;
  *) echo "사용법: scripts/check.sh [templates]" >&2; exit 2 ;;
esac
