#!/usr/bin/env bash
# scripts/issue-graph.sh 의 테스트. PATH 의 가짜 gh 가 임시 폴더의 고정된 이슈 JSON 을 돌려준다.
# 실행 (저장소 루트에서): scripts/tests/issue-graph.test.sh
set -u

SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/issue-graph.sh"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
REPO=https://github.com/o/r/issues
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

# 가짜 gh 는 `gh issue view <번호 또는 주소> --json <필드>` 에만 <이슈 번호>.json 으로 답한다.
mkdir -p "$TMP/bin"
cat >"$TMP/bin/gh" <<'EOF'
#!/usr/bin/env bash
[[ "$1 $2" == "issue view" && "$4" == "--json" ]] || { echo "fake gh: unexpected call: $*" >&2; exit 1; }
file="$FAKE_GH_DIR/${3##*/}.json"
[[ -f "$file" ]] || { echo "fake gh: no issue $3" >&2; exit 1; }
cat "$file"
EOF
chmod +x "$TMP/bin/gh"
export PATH="$TMP/bin:$PATH"

# epic <경우> <번호> <하위 이슈 번호>...
epic() {
  local dir="$TMP/$1" n=$2; shift 2
  mkdir -p "$dir"
  jq -n --argjson n "$n" --arg r "$REPO" '{number: $n, title: "Epic \($n)", url: "\($r)/\($n)",
    subIssues: {nodes: [$ARGS.positional[] | {number: tonumber, url: "\($r)/\(.)"}]}}' --args "$@" >"$dir/$n.json"
}

# sub <경우> <번호> <OPEN|CLOSED> <제목> <막는 이슈>... 막는 이슈는 <번호 또는 주소>=<OPEN|CLOSED>
sub() {
  local dir="$TMP/$1" n=$2 state=$3 title=$4; shift 4
  jq -n --argjson n "$n" --arg s "$state" --arg t "$title" --arg r "$REPO" '
    {number: $n, title: $t, state: $s, url: "\($r)/\($n)",
     blockedBy: {nodes: [$ARGS.positional[] | split("=") as [$ref, $st]
       | (if ($ref | test("^[0-9]+$")) then "\($r)/\($ref)" else $ref end) as $u
       | {number: ($u | split("/") | last | tonumber), state: $st, title: "Blocker \($ref)", url: $u}]}}' \
    --args "$@" >"$dir/$n.json"
}

# run <경우> <인자>...: OUT, ERR, CODE 를 채운다
run() {
  local dir="$TMP/$1"; shift
  OUT=$(FAKE_GH_DIR="$dir" TMPDIR="$TMP/tmpdir" "$SCRIPT" "$@" 2>"$TMP/err")
  CODE=$?
  ERR=$(cat "$TMP/err")
}

# group_of <html 파일> <이슈 표시>: 묶음 목록에서 그 이슈 줄의 data-group
group_of() { grep -o "<li data-group=\"[^\"]*\" data-issue=\"$2\"" "$1" | sed 's/<li data-group="\([^"]*\)".*/\1/'; }
has_box() { grep -q "<g class=\"box $3\" data-issue=\"$2\"" "$1"; }
has_arrow() { grep -q "<path class=\"arrow$4\" data-from=\"$2\" data-to=\"$3\"" "$1"; }
arrow_count() { grep -c '<path class="arrow' "$1"; }

mkdir -p "$TMP/tmpdir"

# A. 막는 이슈 없음: 열린 하위 이슈가 모두 시작 묶음 1 에 있고 화살표가 없다.
epic a 1 2 3 4
sub a 2 OPEN 'Title with <b> & "quotes"'
sub a 3 OPEN 'Three'
sub a 4 OPEN 'Four'
run a 1 "$TMP/a.html"
check "막는 이슈 없음: 0 으로 끝난다" '[[ $CODE -eq 0 ]]'
check "막는 이슈 없음: 출력 경로만 출력한다" '[[ "$OUT" == "$TMP/a.html" ]]'
check "막는 이슈 없음: 파일을 쓴다" '[[ -s "$TMP/a.html" ]]'
check "막는 이슈 없음: 하위 이슈마다 상자가 있다" 'has_box "$TMP/a.html" "#2" open && has_box "$TMP/a.html" "#3" open && has_box "$TMP/a.html" "#4" open'
check "막는 이슈 없음: 모두 시작 묶음 1 에 있다" '[[ "$(group_of "$TMP/a.html" "#2") $(group_of "$TMP/a.html" "#3") $(group_of "$TMP/a.html" "#4")" == "start-1 start-1 start-1" ]]'
check "막는 이슈 없음: 화살표가 없다" '[[ "$(arrow_count "$TMP/a.html")" == 0 ]]'
check "막는 이슈 없음: 시작 묶음 2 가 없다" '! grep -q "data-group=\"start-2\"" "$TMP/a.html"'
check "제목은 이스케이프된다" 'grep -q "Title with &lt;b&gt; &amp; &quot;quotes&quot;" "$TMP/a.html" && ! grep -q "Title with <b>" "$TMP/a.html"'
check "단독 파일: 바깥 스크립트나 스타일시트가 없다" '! grep -Eq "<script[^>]+src=|<link[^>]+href=" "$TMP/a.html"'

# B. 닫힌 하위 이슈, 에픽 안과 밖의 닫힌 막는 이슈, 이어진 막는 관계.
epic b 10 11 12 13 14
sub b 11 CLOSED 'Eleven'
sub b 12 OPEN 'Twelve' 11=CLOSED
sub b 13 OPEN 'Thirteen' 12=OPEN
sub b 14 OPEN 'Fourteen' 99=CLOSED
run b 10 "$TMP/b.html"
check "닫힘: 0 으로 끝난다" '[[ $CODE -eq 0 ]]'
check "닫힌 하위 이슈: 닫힌 상자로 그린다" 'has_box "$TMP/b.html" "#11" closed'
check "닫힌 하위 이슈: 어느 시작 묶음에도 없다" '[[ -z "$(group_of "$TMP/b.html" "#11")" ]]'
check "닫힌 막는 이슈: 막히던 이슈를 시작할 수 있다" '[[ "$(group_of "$TMP/b.html" "#12")" == start-1 ]]'
check "닫힌 막는 이슈: 화살표는 그린다" 'has_arrow "$TMP/b.html" "#11" "#12" " done"'
check "열린 막는 이슈: 다음 시작 묶음에 있다" '[[ "$(group_of "$TMP/b.html" "#13")" == start-2 ]]'
check "열린 막는 이슈: 화살표" 'has_arrow "$TMP/b.html" "#12" "#13" ""'
check "에픽 밖의 닫힌 막는 이슈: 막히던 이슈를 시작할 수 있다" '[[ "$(group_of "$TMP/b.html" "#14")" == start-1 ]]'
check "에픽 밖의 닫힌 막는 이슈: 밖이라고 표시한다" 'has_box "$TMP/b.html" "#99" "closed outside"'
check "에픽 밖의 닫힌 막는 이슈: 화살표" 'has_arrow "$TMP/b.html" "#99" "#14" " done"'
check "닫힘: 화살표가 셋이다" '[[ "$(arrow_count "$TMP/b.html")" == 3 ]]'

# C. 다른 저장소에 있는 에픽 밖의 열린 막는 이슈와, 그 뒤에서 기다리는 이슈.
epic c 20 21 22 23 24
sub c 21 OPEN 'Twenty-one' https://github.com/x/y/issues/5=OPEN
sub c 22 OPEN 'Twenty-two' 21=OPEN
sub c 23 OPEN 'Twenty-three'
sub c 24 OPEN 'Twenty-four' 23=OPEN
run c 20 "$TMP/c.html"
check "에픽 밖: 0 으로 끝난다" '[[ $CODE -eq 0 ]]'
check "에픽 밖: 저장소 이름과 함께 밖이라고 표시한 상자" 'has_box "$TMP/c.html" "x/y#5" "open outside"'
check "에픽 밖: 밖을 기다림 묶음" '[[ "$(group_of "$TMP/c.html" "#21")" == waiting-outside ]]'
check "에픽 밖: 기다림 묶음이 밖의 이슈를 적는다" 'grep -q "data-issue=\"#21\">.*기다리는 이슈: x/y#5" "$TMP/c.html"'
check "에픽 밖: 그 뒤의 이슈도 기다리며 무엇을 기다리는지 적는다" '[[ "$(group_of "$TMP/c.html" "#22")" == waiting-outside ]] && grep -q "data-issue=\"#22\">.*기다리는 이슈: #21" "$TMP/c.html"'
check "에픽 밖: 막히지 않은 이슈는 시작한다" '[[ "$(group_of "$TMP/c.html" "#23")" == start-1 ]]'
check "에픽 밖: 막히지 않은 이슈 뒤에 시작 묶음 2" '[[ "$(group_of "$TMP/c.html" "#24")" == start-2 ]]'
check "에픽 밖: 시작 묶음이 둘일 때 기다리는 이슈는 한 번만 나온다" '[[ "$(grep -c "data-group=\"[^\"]*\" data-issue=\"#21\"" "$TMP/c.html")" == 1 ]]'
check "에픽 밖: 밖의 이슈에서 오는 화살표" 'has_arrow "$TMP/c.html" "x/y#5" "#21" " outside"'

# D. 순환: 그래도 파일을 쓰고, 순환을 출력하고, 0 이 아닌 값으로 끝난다.
epic d 30 31 32 33 34
sub d 31 OPEN 'Thirty-one' 32=OPEN
sub d 32 OPEN 'Thirty-two' 31=OPEN
sub d 33 OPEN 'Thirty-three' 32=OPEN
sub d 34 OPEN 'Thirty-four'
run d 30 "$TMP/d.html"
check "순환: 0 이 아닌 값으로 끝난다" '[[ $CODE -ne 0 ]]'
check "순환: 그래도 파일을 쓰고 경로를 출력한다" '[[ -s "$TMP/d.html" && "$OUT" == "$TMP/d.html" ]]'
check "순환: 순환에 든 이슈를 출력한다" '[[ "$ERR" == *"#31"* && "$ERR" == *"#32"* && "$ERR" != *"#33"* ]]'
check "순환: 순환에 든 이슈를 표시한다" '[[ "$(group_of "$TMP/d.html" "#31") $(group_of "$TMP/d.html" "#32")" == "cycle cycle" ]]'
check "순환: 순환에 막힌 이슈는 순환에 들지 않는다" '[[ "$(group_of "$TMP/d.html" "#33")" == blocked-by-cycle ]]'
check "순환: 막히지 않은 이슈는 시작한다" '[[ "$(group_of "$TMP/d.html" "#34")" == start-1 ]]'
check "순환: 순환의 화살표를 표시한다" 'has_arrow "$TMP/d.html" "#32" "#31" " cycle" && has_arrow "$TMP/d.html" "#31" "#32" " cycle"'
check "순환: 순환에서 나가는 화살표는 표시하지 않는다" 'has_arrow "$TMP/d.html" "#32" "#33" ""'

# F. 순환에 든 이슈 하나가 에픽 밖의 열린 이슈도 기다림: 그래도 순환이다.
epic f 60 61 62
sub f 61 OPEN 'Sixty-one' 62=OPEN https://github.com/x/y/issues/5=OPEN
sub f 62 OPEN 'Sixty-two' 61=OPEN
run f 60 "$TMP/f.html"
check "밖의 막는 이슈가 있는 순환: 0 이 아닌 값으로 끝난다" '[[ $CODE -ne 0 && "$ERR" == *"#61"* && "$ERR" == *"#62"* ]]'
check "밖의 막는 이슈가 있는 순환: 둘 다 순환에 든다" '[[ "$(group_of "$TMP/f.html" "#61") $(group_of "$TMP/f.html" "#62")" == "cycle cycle" ]]'

# G. 화살표 하나로 이어진 두 순환: 잇는 화살표는 순환으로 표시하지 않는다.
epic g 70 71 72 73 74
sub g 71 OPEN 'Seventy-one' 72=OPEN
sub g 72 OPEN 'Seventy-two' 71=OPEN
sub g 73 OPEN 'Seventy-three' 72=OPEN 74=OPEN
sub g 74 OPEN 'Seventy-four' 73=OPEN
run g 70 "$TMP/g.html"
check "이어진 두 순환: 각 순환 안의 화살표를 표시한다" 'has_arrow "$TMP/g.html" "#71" "#72" " cycle" && has_arrow "$TMP/g.html" "#74" "#73" " cycle"'
check "이어진 두 순환: 잇는 화살표는 표시하지 않는다" 'has_arrow "$TMP/g.html" "#72" "#73" ""'

# H. 다른 저장소의 하위 이슈에는 그 저장소 이름을 붙인다.
epic h 80 81
jq '.subIssues.nodes = [{number: 81, url: "https://github.com/x/y/issues/81"}]' "$TMP/h/80.json" >"$TMP/h/epic.json" && mv "$TMP/h/epic.json" "$TMP/h/80.json"
jq -n '{number: 81, title: "Elsewhere", state: "OPEN", url: "https://github.com/x/y/issues/81", blockedBy: {nodes: []}}' >"$TMP/h/81.json"
run h 80 "$TMP/h.html"
check "다른 저장소의 하위 이슈: 그 저장소 이름을 붙인다" '[[ $CODE -eq 0 && "$(group_of "$TMP/h.html" "x/y#81")" == start-1 ]]'

# I. 넣어 둔 데이터에 모든 상자가 있어 다른 도구로 그릴 수 있다.
graph_data() { sed -n 's/.*<script type="application\/json" id="graph-data">\(.*\)<\/script>.*/\1/p' "$1"; }
check "그림 데이터: JSON 으로 읽힌다" 'graph_data "$TMP/b.html" | jq -e . >/dev/null'
check "그림 데이터: 닫힌 하위 이슈 상자에 제목과 상태가 있다" 'graph_data "$TMP/b.html" | jq -e "[.columns[].boxes[] | select(.label == \"#11\")] | .[0] | .title == \"Eleven\" and .state == \"CLOSED\"" >/dev/null'
check "그림 데이터: 밖의 상자" 'graph_data "$TMP/b.html" | jq -e "any(.columns[].boxes[]; .label == \"#99\" and .kind == \"outside\")" >/dev/null'
check "그림 데이터: 묶음과 화살표" 'graph_data "$TMP/b.html" | jq -e "(.groups | map(.id)) == [\"start-1\", \"start-2\"] and (.arrows | length) == 3" >/dev/null'

# E. 기본 출력 경로, 인자, 하위 이슈 없는 에픽.
run a 1
check "기본 출력: TMPDIR 아래에 에픽 번호로 된 이름" '[[ $CODE -eq 0 && "$OUT" == "$TMP/tmpdir/issue-graph-1.html" && -s "$OUT" ]]'
run a
check "인자 없음: 사용법과 함께 실패한다" '[[ $CODE -ne 0 && "$ERR" == *"사용"* ]]'
run a abc
check "에픽 번호는 숫자여야 한다" '[[ $CODE -ne 0 && -z "$OUT" ]]'
epic e 40
run e 40 "$TMP/e.html"
check "하위 이슈 없는 에픽: 실패하고 아무것도 쓰지 않는다" '[[ $CODE -ne 0 && "$ERR" == *"하위 이슈가 없다"* && ! -e "$TMP/e.html" ]]'

echo "$passed passed, $failed failed"
((failed == 0))
