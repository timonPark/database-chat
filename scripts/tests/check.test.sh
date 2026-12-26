#!/usr/bin/env bash
# scripts/check.sh 의 테스트. 임시 복제본을 일부러 깨뜨려 본다. 템플릿 검사는 npm 에서 패키지를 받는다.
# 돌리기 (저장소 루트에서, npm ci 뒤): scripts/tests/check.test.sh
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

make_repo() {
  git clone -q --shared "$ROOT" "$WORK/$1" && cd "$WORK/$1" || exit 1
  cp "$ROOT/scripts/check.sh" scripts/check.sh
  ln -s "$ROOT/node_modules" node_modules
  echo node_modules >>.git/info/exclude
  git update-ref refs/remotes/origin/main HEAD
}

# 인자: 기대(pass|fail) 출력에 있어야 할 말, 검사 명령의 인자
expect() {
  local want=$1 text=$2 before output result=pass
  shift 2
  before=$(git status --short)
  output=$(scripts/check.sh "$@" 2>&1) || result=fail
  if [ "$result" != "$want" ] || ! grep -qF -- "$text" <<<"$output"; then
    printf '기대: %s, "%s"\n결과: %s\n%s\n' "$want" "$text" "$result" "$output"
    return 1
  fi
  [ "$(git status --short)" = "$before" ] || { echo "작업 폴더가 바뀜"; return 1; }
}

# scripts/check.sh 는 uname 으로 Windows 를 가리고, 거기서는 macOS 에 없는 timeout 을 쓴다. 인자: 흉내 낼 OS, expect 의 인자
expect_on() {
  local os=$1
  shift
  mkdir -p "$WORK/$os"
  printf '#!/bin/sh\necho %s\n' "$os" >"$WORK/$os/uname"
  printf '#!/bin/sh\nexec perl -e "alarm shift; exec @ARGV" "$@"\n' >"$WORK/$os/timeout"
  chmod +x "$WORK/$os/uname" "$WORK/$os/timeout"
  PATH="$WORK/$os:$PATH" expect "$@"
}

# Windows 에서 표준 입력이 파이프이면 CLI 는 이름을 찍은 뒤 이 오류로 끝난다. 인자: 오류 문구, 표준 출력에 찍을 말
write_cli_ending_with() {
  printf '#!/usr/bin/env node\nconsole.log("%s");\nconsole.error("Error: %s");\nprocess.exit(1);\n' "${2-create-database-chat}" "$1" >src/index.ts
}
TTY_ERROR="TTY initialization failed: uv_tty_init returned EBADF (bad file descriptor)"

append_type_error() { echo 'const broken: number = "text";' >>"$1"; }

# 앞선 빌드가 남긴 dist 가 실행 권한 누락을 가리지 않는지도 본다
test_cli_passes_then_missing_permission_fails() {
  expect pass "통과" || return 1
  case $(uname -s) in MINGW* | MSYS*) return ;; esac # Git Bash 에서는 실행 권한이 늘 있는 것으로 나온다
  sed -i.bak 's/"build": .*/"build": "tsc",/' package.json && rm package.json.bak
  grep -q '"build": "tsc",' package.json || { echo "package.json 을 바꾸지 못함"; return 1; }
  expect fail "실행 권한"
}

test_cli_type_error_fails() {
  append_type_error src/index.ts
  expect fail "빌드"
}

test_cli_without_start_screen_fails() {
  printf '#!/usr/bin/env node\nconsole.error("create-database-chat");\n' >src/index.ts
  expect fail "시작 화면"
}

test_cli_that_never_ends_fails() {
  printf '#!/usr/bin/env node\nconsole.log("create-database-chat");\nsetInterval(() => {}, 1000);\n' >src/index.ts
  CHECK_TIMEOUT=2 expect fail "시작 화면"
}

test_tty_error_passes_only_on_windows() {
  write_cli_ending_with "$TTY_ERROR"
  expect_on MINGW64_NT-10.0 pass "첫 질문과 실행 권한은 확인하지 못했습니다" || return 1
  expect_on Darwin fail "시작 화면" || return 1
  expect_on Linux fail "시작 화면"
}

test_other_errors_fail_on_windows() {
  write_cli_ending_with "다른 오류"
  expect_on MINGW64_NT-10.0 fail "다른 오류" || return 1
  write_cli_ending_with "$TTY_ERROR" ""
  expect_on MINGW64_NT-10.0 fail "uv_tty_init" || return 1
  write_cli_ending_with "앞의 오류\\n$TTY_ERROR"
  expect_on MINGW64_NT-10.0 fail "앞의 오류"
}

test_windows_never_claims_permission() {
  printf '#!/usr/bin/env node\nconsole.log("create-database-chat");\n' >src/index.ts
  expect_on MINGW64_NT-10.0 pass "첫 질문과 실행 권한은 확인하지 못했습니다" || return 1
  expect_on Linux pass "통과: CLI 빌드, 실행 권한, 시작 화면"
}

test_unchanged_templates_pass() {
  expect pass "달라진 템플릿이 없습니다" templates
}

test_deleted_template_is_skipped() {
  rm -r templates/mac/claude-mysql
  mkdir -p templates/mac/claude-mysql/node_modules
  expect pass "달라진 템플릿이 없습니다" templates
}

test_template_without_package_json_fails() {
  rm templates/mac/claude-mysql/package.json
  expect fail "실패: templates/mac/claude-mysql" templates
}

test_missing_origin_main_fails() {
  git update-ref -d refs/remotes/origin/main
  expect fail "origin/main" templates
}

test_unknown_argument_fails() {
  expect fail "사용법" template
}

test_only_broken_template_is_named() {
  append_type_error templates/mac/codex-mysql/server.ts
  echo '// 바뀜' >>templates/mac/claude-mssql/server.ts
  git -c user.name=t -c user.email=t@example.invalid commit -qam change
  expect fail "실패: templates/mac/codex-mysql" templates || return 1
  scripts/check.sh templates 2>&1 | grep -q "타입 검사 통과: templates/mac/claude-mssql.*TS7016) 1건" ||
    { echo "TS7016 만 있는 템플릿이 통과하지 않음"; return 1; }
}

# 공유 파일이 바뀌면 그것을 쓰는 템플릿만 모두 검사한다
test_shared_file_type_error_fails() {
  append_type_error templates/shared/all/mysql/scripts/mysql-auth.ts
  expect fail "실패: templates/mac/claude-mysql" templates || return 1
  scripts/check.sh templates >"$WORK/shared-output" 2>&1
  for template in {mac,windows}/{claude,codex,gemini}-mysql; do
    grep -q "실패: templates/$template" "$WORK/shared-output" || { echo "$template 을 검사하지 않음"; return 1; }
  done
  ! grep -qE -e "-(mongodb|oracle|mssql|postgresql)" "$WORK/shared-output" || { echo "쓰지 않는 템플릿도 검사함"; return 1; }
}

test_new_shared_file_type_error_fails() {
  mkdir -p templates/shared/mac/oracle/scripts
  echo 'const broken: string = 1;' >templates/shared/mac/oracle/scripts/new-file.ts
  expect fail "scripts/new-file.ts" templates
}

test_overlapping_file_fails() {
  mkdir -p templates/mac/claude-mysql/scripts
  echo 'export {};' >templates/mac/claude-mysql/scripts/history-db.ts
  # Windows 에서는 경로가 scripts\history-db.ts 로 나온다
  expect fail "history-db.ts (templates/shared/mac/common, templates/mac/claude-mysql)" templates
}

test_error_outside_tsconfig_fails() {
  append_type_error templates/windows/claude-mysql/scripts/generate-erd.ts
  echo 'const broken: string = 1;' >templates/windows/claude-mysql/scripts/new-file.ts
  expect fail "scripts/generate-erd.ts" templates || return 1
  expect fail "scripts/new-file.ts" templates
}

test_changed_file_outside_tsconfig_passes() {
  echo '// 바뀜' >>templates/windows/claude-mysql/scripts/generate-erd.ts
  expect pass "타입 검사 통과: templates/windows/claude-mysql" templates
}

test_install_failure_fails() {
  echo '{' >templates/mac/claude-mysql/package.json
  expect fail "실패: templates/mac/claude-mysql 패키지 설치" templates
}

test_missing_tsc_fails() {
  (cd templates/mac/claude-mysql && npm pkg delete devDependencies.typescript)
  expect fail "실패: templates/mac/claude-mysql 타입 검사" templates
}

run_test() {
  if (make_repo "$1" && "$1") >"$WORK/$1.log" 2>&1; then
    echo "통과: $1"
  else
    echo "실패: $1"
    sed 's/^/  /' "$WORK/$1.log"
    touch "$WORK/failed"
  fi
}

for name in $(compgen -A function test_); do run_test "$name" & done
wait
[ ! -e "$WORK/failed" ]
