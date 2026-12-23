#!/usr/bin/env bash
# scripts/project-status.sh 의 테스트. 경우마다 스크립트 사본과 자기 CLAUDE.md 가 있는 임시 저장소를 만든다.
# PATH 의 가짜 gh 가 스크립트의 호출에 답하고, 호출마다 한 줄씩 적어 둔다.
# 실행 (저장소 루트에서): scripts/tests/project-status.test.sh
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SCRIPT="$ROOT/scripts/project-status.sh"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
passed=0
failed=0

check() {
  if eval "$2"; then
    passed=$((passed + 1))
  else
    failed=$((failed + 1))
    echo "FAIL: $1" >&2
  fi
}

mkdir -p "$TMP/bin"
cat >"$TMP/bin/gh" <<'EOF'
#!/usr/bin/env bash
printf '%s\n' "$(printf '%s ' "$@" | tr '\n' ' ')" >>"$FAKE_GH_LOG"
case "$1 $2" in
  "project field-list") cat "$FAKE_GH_FIELDS" ;;
  "project view") echo "PVT_project" ;;
  "issue view") echo "https://github.com/o/r/issues/$3" ;;
  "project item-add") echo "PVTI_item" ;;
  "project item-edit") ;;
  "api graphql") echo "${FAKE_ACTUAL_START:-}" ;;
  *) echo "fake gh: unexpected call: $*" >&2; exit 1 ;;
esac
EOF
chmod +x "$TMP/bin/gh"
export PATH="$TMP/bin:$PATH"

# README.md 의 설치 단계대로 만든 프로젝트의 필드.
jq -n '{fields: [
  {id: "F_title", name: "Title"},
  {id: "F_status", name: "Status", options: [
    {id: "O_todo", name: "Todo"}, {id: "O_progress", name: "In Progress"}, {id: "O_done", name: "Done"}]},
  {id: "F_start", name: "시작일"}, {id: "F_target", name: "마감일"},
  {id: "F_actual_start", name: "실제 시작일"}, {id: "F_actual_finish", name: "실제 완료일"}]}' >"$TMP/fields.json"
export FAKE_GH_FIELDS="$TMP/fields.json"

# repo <경우> [<설정 표의 줄>...]: 스크립트 사본이 있는 저장소. 줄을 주지 않으면 CLAUDE.md 가 없다.
repo() {
  local dir="$TMP/$1"; shift
  mkdir -p "$dir/scripts"
  cp "$SCRIPT" "$dir/scripts/project-status.sh"
  if (($# > 0)); then
    printf '%s\n' '# 어떤 프로젝트' '' '| 항목 | 값 |' '|---|---|' '| 기본 브랜치 | `main` |' "$@" '| 마일스톤 | 없음 |' >"$dir/CLAUDE.md"
  fi
}

# run <경우> <인자>...: OUT, ERR, CODE, LOG(gh 호출, 한 줄에 하나)를 채운다
run() {
  local dir="$TMP/$1"; shift
  : >"$TMP/log"
  OUT=$("${RUN_ENV[@]}" FAKE_GH_LOG="$TMP/log" "$dir/scripts/project-status.sh" "$@" 2>"$TMP/err")
  CODE=$?
  ERR=$(cat "$TMP/err")
  LOG=$(cat "$TMP/log")
}
RUN_ENV=(env)

called() { grep -qF -- "$1" <<<"$LOG"; }
calls() { grep -cF -- "$1" <<<"$LOG"; }
# uses <소유자> <번호>: 프로젝트를 가리키는 세 호출이 이 프로젝트를 가리킨다
uses() {
  called "project field-list $2 --owner $1 " && called "project view $2 --owner $1 " \
    && called "project item-add $2 --owner $1 " && [[ "$(calls ' --owner ')" == 3 ]]
}
# reads <테스트 이름> <소유자> <번호> <설정 표의 줄>...
reads() {
  local name=$1 owner=$2 number=$3; shift 3
  form=$((form + 1))
  repo "form$form" "$@"
  run "form$form" 5 done
  check "설정: $name" '[[ $CODE -eq 0 ]] && uses "$owner" "$number"'
}
# refuses <테스트 이름> <메시지에 있는 글> [<설정 표의 줄>...]
refuses() {
  local name=$1 text=$2; shift 2
  form=$((form + 1))
  repo "form$form" "$@"
  run "form$form" 5 done
  check "설정: $name: 종료 코드 2, 출력 없음" '[[ $CODE -eq 2 && -z "$OUT" ]]'
  check "설정: $name: gh 를 부르지 않는다" '[[ -z "$LOG" ]]'
  check "설정: $name: 메시지가 무엇이 잘못인지 말한다" '[[ "$ERR" == *"$text"* ]]'
  check "설정: $name: 메시지에 설정 이름, 파일, 주소의 형식이 있다" \
    '[[ "$ERR" == *"\"GitHub 프로젝트\""* && "$ERR" == *"$TMP/form$form/CLAUDE.md"* && "$ERR" == *"$URL_FORM"* ]]'
}
form=0
URL_FORM='https://github.com/users/<소유자>/projects/<번호> 또는 https://github.com/orgs/<소유자>/projects/<번호>'
TODAY=$(date '+%Y-%m-%d')
EDIT="project item-edit --id PVTI_item --project-id PVT_project --field-id"

# A. 세 명령이 적는 값. 설정에 사용자의 프로젝트가 있다.
repo a '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |'

run a 12 todo 2026-01-01 2026-01-31
check "todo: 0 으로 끝나고 마지막 줄을 출력한다" '[[ $CODE -eq 0 && "$OUT" == "#12 → Todo" ]]'
check "todo: 준 프로젝트를 쓴다" 'uses octo 7'
check "todo: 필드를 100개까지 JSON 으로 읽는다" 'called "project field-list 7 --owner octo --limit 100 --format json "'
check "todo: 이슈를 주소로 넣는다" 'called "issue view 12 --json url " && called "project item-add 7 --owner octo --url https://github.com/o/r/issues/12 "'
check "todo: Status 가 Todo 가 된다" 'called "$EDIT F_status --single-select-option-id O_todo "'
check "todo: 시작일과 마감일을 채운다" 'called "$EDIT F_start --date 2026-01-01 " && called "$EDIT F_target --date 2026-01-31 "'
check "todo: 그 밖에는 적지도 읽지도 않는다" '[[ "$(calls "project item-edit")" == 3 && "$(calls "api graphql")" == 0 ]]'

run a 12 in-progress
check "in-progress: 0 으로 끝나고 마지막 줄을 출력한다" '[[ $CODE -eq 0 && "$OUT" == "#12 → In Progress" ]]'
check "in-progress: 준 프로젝트를 쓴다" 'uses octo 7'
check "in-progress: Status 가 In Progress 가 된다" 'called "$EDIT F_status --single-select-option-id O_progress "'
check "in-progress: 항목의 실제 시작일을 읽는다" 'called "api graphql -f id=PVTI_item -f name=실제 시작일 "'
check "in-progress: 빈 실제 시작일을 오늘로 채운다" 'called "$EDIT F_actual_start --date $TODAY "'
check "in-progress: 그 밖에는 적지 않는다" '[[ "$(calls "project item-edit")" == 2 ]]'

FAKE_ACTUAL_START=2026-01-05 run a 12 in-progress
check "in-progress: 채워진 실제 시작일은 바꾸지 않는다" '[[ $CODE -eq 0 && "$OUT" == "#12 → In Progress" && "$(calls "--date")" == 0 ]]'
check "in-progress: 실제 시작일이 채워져 있으면 Status 만 적는다" '[[ "$(calls "project item-edit")" == 1 ]] && called "$EDIT F_status "'

run a 12 done
check "done: 0 으로 끝나고 마지막 줄을 출력한다" '[[ $CODE -eq 0 && "$OUT" == "#12 → Done" ]]'
check "done: 준 프로젝트를 쓴다" 'uses octo 7'
check "done: Status 가 Done 이 된다" 'called "$EDIT F_status --single-select-option-id O_done "'
check "done: 실제 완료일을 오늘로 채운다" 'called "$EDIT F_actual_finish --date $TODAY "'
check "done: 그 밖에는 적지도 읽지도 않는다" '[[ "$(calls "project item-edit")" == 2 && "$(calls "api graphql")" == 0 ]]'

# B. 필드와 인자: 아무것도 바꾸지 않고 실패하는 경우.
# without <파일> <필드 이름>...: 그 필드들이 없는 필드 목록을 만든다
without() {
  local out=$1; shift
  jq 'del(.fields[] | select(.name as $n | any($ARGS.positional[]; . == $n)))' --args "$@" <"$TMP/fields.json" >"$TMP/$out"
}
# unchanged: 필드 목록을 읽은 것 말고는 gh 를 부르지 않았다 (프로젝트 id 도 이슈 주소도 읽기 전이다)
unchanged() { [[ "$LOG" == "project field-list "* && "$LOG" != *$'\n'* ]]; }

without no-finish.json "실제 완료일"
FAKE_GH_FIELDS="$TMP/no-finish.json" run a 12 done
check "필드: done 에 실제 완료일이 없으면 종료 코드 2 로 실패하고 그 필드를 알린다" '[[ $CODE -eq 2 && -z "$OUT" && "$ERR" == *"프로젝트에 필드가 없다: '"'"'실제 완료일'"'"'"* ]]'
check "필드: done 에 실제 완료일이 없으면 프로젝트에 있는 필드를 알린다" '[[ "$ERR" == *"프로젝트에 있는 필드: Title, Status, 시작일, 마감일, 실제 시작일"* ]]'
check "필드: done 에 실제 완료일이 없으면 설치 단계를 가리킨다" '[[ "$ERR" == *"README.md 의 설치 단계"* ]]'
check "필드: done 에 실제 완료일이 없으면 이슈를 넣지도 값을 적지도 않는다" 'unchanged'
FAKE_GH_FIELDS="$TMP/no-finish.json" run a 12 todo 2026-01-01 2026-01-31
check "필드: 없는 필드가 필요하지 않은 명령은 그대로 된다" '[[ $CODE -eq 0 && "$OUT" == "#12 → Todo" ]]'

without no-target.json "마감일"
FAKE_GH_FIELDS="$TMP/no-target.json" run a 12 todo 2026-01-01 2026-01-31
check "필드: todo 에 마감일이 없으면 종료 코드 2 로 실패하고 그 필드를 알린다" '[[ $CODE -eq 2 && "$ERR" == *"프로젝트에 필드가 없다: '"'"'마감일'"'"'"* ]]'
check "필드: todo 에 마감일이 없으면 이슈를 넣지도 값을 적지도 않는다" 'unchanged'
without no-planned.json "시작일" "마감일"
FAKE_GH_FIELDS="$TMP/no-planned.json" run a 12 todo 2026-01-01 2026-01-31
check "필드: 필드가 둘 없으면 둘 다 알린다" '[[ $CODE -eq 2 && "$ERR" == *"프로젝트에 필드가 없다: '"'"'시작일'"'"' '"'"'마감일'"'"'"* ]] && unchanged'

without no-actual-start.json "실제 시작일"
FAKE_GH_FIELDS="$TMP/no-actual-start.json" run a 12 in-progress
check "필드: in-progress 에 실제 시작일이 없으면 종료 코드 2 로 실패하고 그 필드를 알린다" '[[ $CODE -eq 2 && "$ERR" == *"프로젝트에 필드가 없다: '"'"'실제 시작일'"'"'"* ]]'
check "필드: in-progress 에 실제 시작일이 없으면 이슈를 넣지도 값을 적지도 읽지도 않는다" 'unchanged && [[ "$(calls "api graphql")" == 0 ]]'

without no-status.json "Status"
FAKE_GH_FIELDS="$TMP/no-status.json" run a 12 done
check "필드: Status 필드가 없으면 종료 코드 2 로 실패하고 Status 를 알린다" '[[ $CODE -eq 2 && "$ERR" == *"프로젝트에 필드가 없다: '"'"'Status'"'"'"* ]]'
check "필드: Status 필드가 없으면 이슈를 넣지도 값을 적지도 않는다" 'unchanged'

jq '(.fields[] | select(.name == "Status") | .options) |= map(select(.name != "Done"))' "$TMP/fields.json" >"$TMP/no-done.json"
FAKE_GH_FIELDS="$TMP/no-done.json" run a 12 done
check "필드: Status 선택지가 없으면 종료 코드 2 로 실패하고 그 선택지를 알린다" '[[ $CODE -eq 2 && -z "$OUT" && "$ERR" == *"Status 선택지가 없다: '"'"'Done'"'"'"* ]]'
check "필드: Status 선택지가 없으면 있는 선택지를 알린다" '[[ "$ERR" == *"프로젝트에 있는 Status 선택지: Todo, In Progress"* ]]'
check "필드: Status 선택지가 없으면 이슈를 넣지도 값을 적지도 않는다" 'unchanged'
FAKE_GH_FIELDS="$TMP/no-done.json" run a 12 in-progress
check "필드: 없는 선택지가 필요하지 않은 명령은 그대로 된다" '[[ $CODE -eq 0 && "$OUT" == "#12 → In Progress" ]]'

run a 12 closed
check "인자: 모르는 상태는 종료 코드 2 로 실패하고 gh 를 부르지 않는다" '[[ $CODE -eq 2 && "$ERR" == *"todo, in-progress, done"* && -z "$LOG" ]]'
run a 12 todo 2026-01-31 2026-01-01
check "인자: 시작일이 마감일보다 늦으면 종료 코드 2 로 실패하고 gh 를 부르지 않는다" '[[ $CODE -eq 2 && "$ERR" == *"YYYY-MM-DD"* && -z "$LOG" ]]'
run a 12 todo 01/01/2026 2026-01-31
check "인자: 다른 형식의 날짜는 종료 코드 2 로 실패하고 gh 를 부르지 않는다" '[[ $CODE -eq 2 && "$ERR" == *"YYYY-MM-DD"* && -z "$LOG" ]]'
run a 12
check "인자: 인자가 하나면 사용법을 알리며 실패하고 gh 를 부르지 않는다" '[[ $CODE -eq 2 && "$ERR" == *"사용:"* && -z "$LOG" ]]'
run a 12 todo 2026-01-01
check "인자: 인자가 셋이면 사용법을 알리며 실패하고 gh 를 부르지 않는다" '[[ $CODE -eq 2 && "$ERR" == *"사용:"* && -z "$LOG" ]]'

# C. 설정에 조직의 프로젝트가 있다.
repo c '| GitHub 프로젝트 | https://github.com/orgs/acme-co/projects/12 |'
run c 3 todo 2026-02-01 2026-02-02
check "설정: 조직의 주소: todo 가 그 소유자와 번호를 쓴다" '[[ $CODE -eq 0 && "$OUT" == "#3 → Todo" ]] && uses acme-co 12'
run c 3 in-progress
check "설정: 조직의 주소: in-progress 가 그 소유자와 번호를 쓴다" '[[ $CODE -eq 0 && "$OUT" == "#3 → In Progress" ]] && uses acme-co 12'
run c 3 done
check "설정: 조직의 주소: done 이 그 소유자와 번호를 쓴다" '[[ $CODE -eq 0 && "$OUT" == "#3 → Done" ]] && uses acme-co 12'

# D. 주소를 적는 여러 형식.
reads "주소만" octo 7 '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |'
reads "백틱 안의 주소" octo 7 '| GitHub 프로젝트 | `https://github.com/users/octo/projects/7` |'
reads "<...> 안의 주소" octo 7 '| GitHub 프로젝트 | <https://github.com/users/octo/projects/7> |'
reads "마크다운 링크" octo 7 '| GitHub 프로젝트 | [팀 보드](https://github.com/users/octo/projects/7) |'
reads "프로젝트의 보기" octo 7 '| GitHub 프로젝트 | https://github.com/users/octo/projects/7/views/1 |'
reads "번호 뒤의 빗금" octo 7 '| GitHub 프로젝트 | https://github.com/users/octo/projects/7/ |'
reads "번호 뒤의 쿼리" acme-co 12 '| GitHub 프로젝트 | https://github.com/orgs/acme-co/projects/12?query=is%3Aopen |'
reads "칸에 다른 글이 있으면 첫 주소를 쓴다" octo 7 '| GitHub 프로젝트 | 팀 보드는 https://github.com/users/octo/projects/7 이고 https://github.com/users/other/projects/99 가 아니다 |'
reads "밑줄이 있는 소유자" octo_corp 7 '| GitHub 프로젝트 | https://github.com/users/octo_corp/projects/7 |'
reads "표 정리 도구가 칸을 빈칸으로 채운 행" octo 7 '|   GitHub 프로젝트     |   https://github.com/users/octo/projects/7      |'
reads "칸 둘레에 빈칸이 없는 행" octo 7 '|GitHub 프로젝트|https://github.com/users/octo/projects/7|'
RUN_ENV=(env LC_ALL=C)
reads "LC_ALL=C 에서도 행 이름을 찾는다" octo 7 '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |'
RUN_ENV=(env)

# E. 행이 둘 이상이면 프로젝트 주소가 있는 첫 행을 쓴다.
SNIPPET_ROW=$(grep -F '| GitHub 프로젝트 |' "$ROOT/CLAUDE-snippet.md")
check "설정: CLAUDE-snippet.md 에 GitHub 프로젝트 행이 하나 있다" '[[ "$(grep -cF "| GitHub 프로젝트 |" "$ROOT/CLAUDE-snippet.md")" == 1 ]]'
reads "스니펫에 실린 행 다음에 채운 행" octo 7 "$SNIPPET_ROW" '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |'
reads "예전 판의 자리표시 다음에 채운 행" octo 7 '| GitHub 프로젝트 | <프로젝트 주소. 쓰지 않으면 `없음`> |' '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |'
reads "없음 행 다음에 채운 행" octo 7 '| GitHub 프로젝트 | 없음 |' '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |'
reads "채운 행이 둘이면 첫 행" octo 7 '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |' '| GitHub 프로젝트 | https://github.com/orgs/acme-co/projects/12 |'

# F. 현재 폴더가 어디든 스크립트가 있는 저장소의 CLAUDE.md 를 읽는다.
repo here '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |'
mkdir -p "$TMP/elsewhere"
printf '%s\n' '| 항목 | 값 |' '|---|---|' '| GitHub 프로젝트 | https://github.com/users/wrong/projects/1 |' >"$TMP/elsewhere/CLAUDE.md"
: >"$TMP/log"
OUT=$(cd "$TMP/elsewhere" && FAKE_GH_LOG="$TMP/log" ../here/scripts/project-status.sh 5 done 2>/dev/null)
CODE=$?
LOG=$(cat "$TMP/log")
check "설정: 다른 폴더에서 돌려도 자기 저장소의 CLAUDE.md 를 읽는다" '[[ $CODE -eq 0 && "$OUT" == "#5 → Done" ]] && uses octo 7'

# G. 프로젝트를 읽을 수 없으면 gh 를 부르기 전에 종료 코드 2 로 끝난다.
refuses "CLAUDE.md 가 없다" "이 없다"
refuses "행이 없다" "\"GitHub 프로젝트\" 행이 없다" '| 관문 | 없음 |'
refuses "없음" "GitHub 프로젝트를 쓰지 않으므로" '| GitHub 프로젝트 | 없음 |'
refuses "백틱 안의 없음" "GitHub 프로젝트를 쓰지 않으므로" '| GitHub 프로젝트 | `없음` |'
refuses "스니펫에 실린 행" "프로젝트 주소가 없다" "$SNIPPET_ROW"
check "설정: 스니펫에 실린 행: 없음으로 읽지 않는다" '[[ "$ERR" != *"GitHub 프로젝트를 쓰지 않으므로"* ]]'
refuses "스니펫에 실린 행 다음에 없음 행" "GitHub 프로젝트를 쓰지 않으므로" "$SNIPPET_ROW" '| GitHub 프로젝트 | 없음 |'
refuses "예전 판의 자리표시" "프로젝트 주소가 없다" '| GitHub 프로젝트 | <프로젝트 주소. 쓰지 않으면 `없음`> |'
refuses "주소 대신 이름" "프로젝트 주소가 없다: 팀 보드" '| GitHub 프로젝트 | 팀 보드 |'
refuses "영어판의 none" "프로젝트 주소가 없다: none" '| GitHub 프로젝트 | none |'
refuses "저장소의 주소" "프로젝트 주소가 없다" '| GitHub 프로젝트 | https://github.com/octo/widgets |'
refuses "번호가 없는 프로젝트 주소" "프로젝트 주소가 없다" '| GitHub 프로젝트 | https://github.com/users/octo/projects/ |'
refuses "자리표시가 그대로인 형식" "프로젝트 주소가 없다" '| GitHub 프로젝트 | https://github.com/users/<소유자>/projects/<번호> |'
refuses "빈 칸" "프로젝트 주소가 없다" '| GitHub 프로젝트 | |'
refuses "표 밖에 적은 설정" "\"GitHub 프로젝트\" 행이 없다" 'GitHub 프로젝트: https://github.com/users/octo/projects/7'
refuses "영어판의 행 이름" "\"GitHub 프로젝트\" 행이 없다" '| GitHub project | https://github.com/users/octo/projects/7 |'
repo g '| GitHub 프로젝트 | 없음 |'
run g
check "설정: 없음은 사용법보다 먼저다. 채우지 않은 값이 그랬던 것과 같다" '[[ $CODE -eq 2 && "$ERR" == *"GitHub 프로젝트를 쓰지 않으므로"* && "$ERR" != *"사용:"* ]]'

# H. 줄 끝: CRLF, 그리고 줄바꿈 없이 끝나는 마지막 줄.
repo crlf
printf '%s\r\n' '| 항목 | 값 |' '|---|---|' '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |' >"$TMP/crlf/CLAUDE.md"
run crlf 5 done
check "설정: CRLF 줄 끝: 주소를 읽는다" '[[ $CODE -eq 0 ]] && uses octo 7'
printf '%s\r\n' '| 항목 | 값 |' '|---|---|' '| GitHub 프로젝트 | 없음 |' >"$TMP/crlf/CLAUDE.md"
run crlf 5 done
check "설정: CRLF 줄 끝: 없음을 없음으로 읽는다" '[[ $CODE -eq 2 && "$ERR" == *"GitHub 프로젝트를 쓰지 않으므로"* && -z "$LOG" ]]'
repo eof
printf '%s' '| GitHub 프로젝트 | https://github.com/users/octo/projects/7 |' >"$TMP/eof/CLAUDE.md"
run eof 5 done
check "설정: 행이 마지막 줄이고 줄바꿈이 없다" '[[ $CODE -eq 0 ]] && uses octo 7'

echo "$passed passed, $failed failed"
((failed == 0))
