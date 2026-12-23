#!/usr/bin/env bash
# Claude + MongoDB 의 인덱스 · ERD 생성 스크립트가 DB 접속 정보를 claude 에 넘기지 않는지 본다 (#296).
# 받은 환경변수를 적는 가짜 claude 를 쓴다. DB 와 진짜 claude 는 필요 없다.
# Windows 용도 돌리지만 macOS · Linux 에서는 claude.exe 를 찾는 부분을 확인하지 못한다.
# 돌리기 (저장소 루트에서, npm ci 뒤): scripts/tests/claude-child-env.test.sh
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

DB_SETTINGS='DB_HOST=fake-host
DB_PORT=1
DB_DATABASE=fake-db
DB_USER_NAME=fake-user
DB_USER_PASSWORD=fake-password'

write_fake_claude() {
  mkdir -p "$WORK/bin"
  cat >"$WORK/bin/claude" <<'FAKE'
#!/usr/bin/env bash
env >received-env
echo erDiagram >erd.mmd
FAKE
  chmod +x "$WORK/bin/claude"
}

# 루트에는 dotenv 가 없어 .env 를 환경변수로 올리는 일만 하는 대역을 둔다
write_dotenv_stub() {
  mkdir -p "$1/node_modules/dotenv"
  echo '{"name":"dotenv","exports":{"./config":"./config.js"}}' >"$1/node_modules/dotenv/package.json"
  echo "process.loadEnvFile('.env');" >"$1/node_modules/dotenv/config.js"
}

make_project() {
  mkdir -p "$1/collections"
  write_dotenv_stub "$1"
  printf '%s\nCLAUDE_MODEL=fake-model\n' "$DB_SETTINGS" >"$1/.env"
  printf '# users\n\n| 필드 | 타입 | 설명 |\n|---|---|---|\n| _id | ObjectId | id |\n' >"$1/collections/users.md"
  echo '# index' >"$1/index.md"
  echo '# mapping' >"$1/collection-mapping.md"
}

run_script() {
  PATH="$WORK/bin:$PATH" "$ROOT/node_modules/.bin/tsx" script.ts </dev/null >output 2>&1
}

# 인자: 스크립트, 접속 정보를 둔 곳(env-file | exported)
check_script() {
  local project
  project=$(mktemp -d "$WORK/project.XXXXXX")
  make_project "$project"
  cp "$ROOT/$1" "$project/script.ts"
  cd "$project" || return 1
  if [ "$2" = exported ]; then
    while read -r setting; do export "${setting?}"; done <<<"$DB_SETTINGS"
  fi
  run_script || { echo "스크립트가 실패함"; cat output; return 1; }
  grep -q '^CLAUDE_MODEL=fake-model$' received-env || { echo "가짜 claude 가 환경변수를 받지 못함"; cat output; return 1; }
  ! grep '^DB_' received-env
}

write_fake_claude
failed=0
for script in {seeds/mongodb,templates/windows/claude-mongodb/scripts}/generate-{index,erd}.ts; do
  for source in env-file exported; do
    if result=$(check_script "$script" "$source"); then
      echo "통과: $script ($source)"
    else
      printf '실패: %s (%s)\n%s\n' "$script" "$source" "$result"
      failed=1
    fi
  done
done
exit "$failed"
