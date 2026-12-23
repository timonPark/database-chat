#!/usr/bin/env bash
# work_history 의 이슈 기록을 만들고 고친다. 양식과 규칙은 work_history/README.md.
# 사용 (저장소 루트에서):
#   scripts/work_history.sh new    <번호> <영문 이름> "<이슈 제목>" <이슈 주소>
#   scripts/work_history.sh append <번호> "<구간 단계. 이름>" <본문 파일 또는 ->
#   scripts/work_history.sh pause  <번호> "<사유>"
#   scripts/work_history.sh resume <번호>
#   scripts/work_history.sh set    <번호> <이슈 카테고리 | 완료 시간 | PR> <값>
# 시각은 지금 시각(YYYY-MM-DD HH:MM)이다. 표는 "## 중단" 절 안에서만 고치고,
# 머리말의 칸은 비어 있을 때만 채운다. 앞의 이력은 바꾸지 않는다.
# 단계마다 항목을 따로 남긴다: append 는 여러 단계를 묶은 제목("before 1-5.")을 받지 않는다.
# bash, awk, date 만 쓴다. 저장소의 언어와 상관없이 돈다.
# 기록 폴더는 WORK_HISTORY_DIR 로 바꿀 수 있다 (테스트용).
set -euo pipefail

RECORD_DIR="${WORK_HISTORY_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/work_history}"
USAGE="사용법은 scripts/work_history.sh 의 맨 위 설명을 본다"

fail() { echo "$1" >&2; exit 1; }
now_text() { date '+%Y-%m-%d %H:%M'; }

# 제목에서 묶인 두 단계 번호: 구간 이름과 번호, 잇는 말 하나 이상, 그리고 구간 이름이 있거나 없는
# 다음 번호 ("before 1-5", "DOCS 1 · after 1"). 소문자로 바꾸고 LC_ALL=C 에서 바이트로 견주므로
# 로캘과 awk 종류에 따라 달라지지 않는다. \342\200\223 은 –, \302\267 은 ·,
# \352\263\274 는 과, \354\231\200 은 와, \353\260\217 은 및.
STEP_PART='(before|after|feat|fix|refactor|data|docs|chore|research)[ \t]+'
STEP_JOINER='(-|\342\200\223|~|,|\302\267|&|/|and|to|\352\263\274|\354\231\200|\353\260\217)[ \t]*'
JOINED_STEPS="(^|[^a-z])${STEP_PART}[0-9][0-9]?[ \t]*(${STEP_JOINER})+(${STEP_PART})?[0-9][0-9]?([^0-9a-z]|\$)"

# 항목의 제목이 여러 단계를 가리키면 실패한다. 첫 마침표 앞(없으면 제목 전체)만 보므로
# 단계 이름이나 그 뒤에 있는 숫자는 받는다.
reject_joined_steps() {
  TITLE="$1" LC_ALL=C awk -v re="$JOINED_STEPS" '
    BEGIN { head = tolower(ENVIRON["TITLE"]); sub(/[.].*/, "", head); exit (head ~ re) }' \
    || fail "제목이 여러 단계를 가리킨다: $1
단계마다 항목을 따로, 그 단계가 끝날 때 남긴다."
}

# 번호 4자리로 시작하는 기록 파일들을 MATCHES 에 담는다.
records_for() {
  [[ "$1" =~ ^[0-9]+$ ]] || fail "이슈 번호는 숫자다: $1"
  shopt -s nullglob
  MATCHES=("$RECORD_DIR/$(printf '%04d' "$((10#$1))")"-*.md)
  shopt -u nullglob
}

find_record() {
  records_for "$1"
  ((${#MATCHES[@]} == 0)) && fail "#$1 의 기록 파일이 없다"
  ((${#MATCHES[@]} > 1)) && fail "#$1 의 기록 파일이 여럿이다"
  echo "${MATCHES[0]}"
}

# work_history/README.md 의 양식대로 새 기록을 만든다. 같은 번호의 기록이 있으면 아무것도 바꾸지 않고 실패한다.
new_record() {
  local number="$1" name="$2" title="$3" url="$4" file
  [[ "$name" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]] || fail "영문 이름은 소문자, 숫자, - 만 쓴다: $name"
  [[ -n "$title" && -n "$url" ]] || fail "$USAGE"
  [[ "$title" != *$'\n'* ]] || fail "이슈 제목은 한 줄이다"
  [[ "$url" =~ ^[^[:space:]|]+$ ]] || fail "이슈 주소에는 빈칸과 | 를 쓰지 않는다: $url"
  records_for "$number"
  ((${#MATCHES[@]} == 0)) || fail "#$number 의 기록 파일이 이미 있다: ${MATCHES[0]}"
  file="$RECORD_DIR/$(printf '%04d' "$((10#$number))")-$name.md"
  # set -C: 검사 뒤에 같은 파일이 생겼어도 덮어쓰지 않는다.
  (set -C; printf '%s\n' \
    "# #$((10#$number)) $title" "" "| 항목 | 값 |" "|---|---|" \
    "| 이슈 | $url |" "| 브랜치 | issue/$((10#$number))-$name |" "| 이슈 카테고리 | |" \
    "| 시작 시간 | $(now_text) |" "| 완료 시간 | |" "| PR | |" "" \
    "## 중단" "" "| 중단 시간 | 중단 사유 | 재개 시간 |" "|---|---|---|" "" "## 이력" >"$file") \
    || fail "기록 파일을 만들 수 없다: $file"
  echo "$file"
}

# awk 의 결과로 파일을 바꾼다. awk 가 실패하면 파일은 그대로다.
rewrite() {
  local file="$1" tmp
  shift
  tmp=$(mktemp)
  if awk "$@" "$file" >"$tmp"; then
    cat "$tmp" >"$file"
    rm -f "$tmp"
  else
    rm -f "$tmp"
    exit 1
  fi
}

# 이력 맨 아래에 `### <시각> <제목>` 항목을 덧붙인다. 본문 앞뒤의 빈 줄은 뺀다.
append_entry() {
  local file="$1" body
  body=$(if [[ "$3" == "-" ]]; then cat; else cat -- "$3"; fi) || fail "본문 파일을 읽을 수 없다: $3"
  reject_joined_steps "$2"
  TITLE="$2" NOW="$(now_text)" BODY="$body" rewrite "$file" '
    { lines[NR] = $0 }
    END {
      n = NR; while (n > 0 && lines[n] == "") n--
      for (i = 1; i <= n; i++) print lines[i]
      print ""; print "### " ENVIRON["NOW"] " " ENVIRON["TITLE"]; print ""
      m = split(ENVIRON["BODY"], b, "\n")
      s = 1; while (s <= m && b[s] ~ /^[ \t]*$/) s++
      e = m; while (e >= s && b[e] ~ /^[ \t]*$/) e--
      for (i = s; i <= e; i++) print b[i]
    }'
}

# 두 번 읽는다: 처음에는 "## 중단" 절에서 고칠 줄을 찾고, 다음에 고쳐 쓴다.
PAUSE_SECTION='
  function in_pause() {
    if ($0 == "## 중단") { inside = 1; return 0 }
    if (inside && $0 ~ /^## /) inside = 0
    return inside
  }'

# 중단 표의 마지막 줄 다음에 `| 시각 | 사유 | |` 를 더한다.
add_pause() {
  REASON="$2" NOW="$(now_text)" rewrite "$1" "$PAUSE_SECTION"'
    NR == FNR { if (in_pause() && $0 ~ /^\|/) row = FNR; next }
    FNR == 1 { if (!row) { print "기록에 '\''## 중단'\'' 절이 없다" > "/dev/stderr"; exit 1 } }
    { print }
    FNR == row { print "| " ENVIRON["NOW"] " | " ENVIRON["REASON"] " | |" }' "$1"
}

# 중단 표에서 재개 시간이 빈 마지막 줄을 지금 시각으로 채운다.
fill_resume() {
  NOW="$(now_text)" rewrite "$1" "$PAUSE_SECTION"'
    NR == FNR { line = $0; sub(/[ \t]+$/, "", line); if (in_pause() && line ~ /\| \|$/) row = FNR; next }
    FNR == 1 { if (!row) { print "재개 시간이 빈 중단 줄이 없다" > "/dev/stderr"; exit 1 } }
    FNR == row { sub(/[ \t]+$/, ""); $0 = substr($0, 1, length($0) - 3) "| " ENVIRON["NOW"] " |" }
    { print }' "$1"
}

# 머리말 표("## 중단" 앞)의 빈 칸을 채운다. 이미 채워진 칸은 바꾸지 않는다.
set_header() {
  case "$2" in
    "이슈 카테고리" | "완료 시간" | "PR") ;;
    *) fail "채울 수 있는 칸은 이슈 카테고리, 완료 시간, PR 이다: $2" ;;
  esac
  CELL="$2" VALUE="$3" rewrite "$1" '
    BEGIN { prefix = "| " ENVIRON["CELL"] " |" }
    $0 == "## 중단" { header_done = 1 }
    !header_done && !found && index($0, prefix) == 1 {
      found = 1; line = $0; gsub(/[ \t]+$/, "", line)
      if (line != prefix " |") { print "'\''" ENVIRON["CELL"] "'\'' 칸은 이미 채워져 있다: " $0 > "/dev/stderr"; failed = 1; exit 1 }
      $0 = prefix " " ENVIRON["VALUE"] " |"
    }
    { print }
    END {
      if (failed) exit 1
      if (!found) { print "머리말에 '\''" ENVIRON["CELL"] "'\'' 칸이 없다" > "/dev/stderr"; exit 1 }
    }'
}

(($# >= 2)) || fail "$USAGE"
if [[ "$1" == "new" ]]; then
  (($# == 5)) || fail "$USAGE"
  new_record "$2" "$3" "$4" "$5"
  exit 0
fi
command="$1"
file=$(find_record "$2")
case "$command:$#" in
  append:4) append_entry "$file" "$3" "$4" ;;
  pause:3) add_pause "$file" "$3" ;;
  resume:2) fill_resume "$file" ;;
  set:4) set_header "$file" "$3" "$4" ;;
  *) fail "$USAGE" ;;
esac
