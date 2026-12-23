#!/usr/bin/env bash
# 에픽의 하위 이슈와 막는 관계를 HTML 파일 하나로 그려, 작업을 시작하기 전에 사용자가 순서를 확인하게 한다
# (docs/issue-workflow/registration.md 의 등록 10단계).
# 사용 (저장소 루트에서): scripts/issue-graph.sh <에픽 번호> [출력 파일]
#   출력 파일을 주지 않으면 ${TMPDIR:-/tmp}/issue-graph-<에픽 번호>.html 에 쓴다. 그 경로를 출력한다.
# 파일에는 하위 이슈마다 상자(번호, 제목, 열림/닫힘), 막는 관계마다 화살표(에픽 밖의 막는 이슈는 밖이라고
# 표시한 상자), 그리고 시작 묶음이 있다: 열린 막는 이슈가 없는 열린 이슈가 먼저, 그다음 그것들이 풀어 주는
# 이슈, 그런 식으로 이어진다. 닫힌 하위 이슈는 어느 묶음에도 없다. 에픽 밖의 열린 이슈를 기다리거나 그런
# 이슈 뒤에 있는 열린 이슈는 "밖을 기다림" 묶음에 있다. 막는 관계가 순환하면 순환을 표시한 채로 파일을 쓰고,
# 순환에 든 이슈를 출력하고, 1 로 끝난다.
# 같은 데이터를 JSON(<script id="graph-data">)으로도 넣어 다른 도구로 그릴 수 있게 한다.
# bash, gh, jq 만 쓴다. 저장소의 언어와 상관없이 돈다.
set -euo pipefail

USAGE="사용: scripts/issue-graph.sh <에픽 번호> [출력 파일]"
fail() { echo "$1" >&2; exit 2; }

(($# >= 1 && $# <= 2)) || fail "$USAGE"
EPIC="$1"
[[ "$EPIC" =~ ^[0-9]+$ ]] || fail "에픽 번호는 숫자다: $EPIC"
TEMP_DIR="${TMPDIR:-/tmp}"
OUTPUT="${2:-${TEMP_DIR%/}/issue-graph-$EPIC.html}"

epic_json=$(gh issue view "$EPIC" --json number,title,url,subIssues)
[[ "$(jq '.subIssues.nodes | length' <<<"$epic_json")" != 0 ]] || fail "에픽 #$EPIC 에 하위 이슈가 없다"

# 하위 이슈는 주소로 읽으므로, 다른 저장소의 하위 이슈는 그 저장소에서 읽는다.
subs_json=$(jq -r '.subIssues.nodes[].url' <<<"$epic_json" | while IFS= read -r url; do
  gh issue view "$url" --json number,title,state,url,blockedBy
done | jq -s '.')

# 모델을 만든다: 상자, 화살표, 묶음, 열.
# shellcheck disable=SC2016
MODEL_JQ='
def repo_of: split("/issues/")[0];
($epic.url | repo_of) as $home
| def issue_label: (if (.url | repo_of) == $home then "#\(.number)" else "\(.url | repo_of | split("/") | .[-2:] | join("/"))#\(.number)" end);
($subs | map(.url)) as $inside
| def inside: . as $u | any($inside[]; . == $u);
($subs | map({url, label: issue_label, title, state,
    blockers: [.blockedBy.nodes[] | {url, label: issue_label, title, state, outside: (.url | inside | not)}]})) as $nodes
| ($nodes | map(select(.state == "OPEN"))) as $open
| def open_inside: [.blockers[] | select(.state == "OPEN" and (.outside | not)) | .url];
  def open_outside: [.blockers[] | select(.state == "OPEN" and .outside) | .label];
  def by_url($u): $nodes[] | select(.url == $u);

# 순환을 먼저 찾는다: 에픽 안의 열린 막는 이슈를 따라가 자기에게 돌아오는 열린 이슈는 순환에 들어 있다.
  def edges($u): [by_url($u) | open_inside[]];
  def reach($u):
    {seen: [], todo: edges($u)}
    | until((.todo | length) == 0;
        .todo[0] as $h | .todo |= .[1:]
        | if any(.seen[]; . == $h) then . else .seen += [$h] | .todo += edges($h) end)
    | .seen;
[$open[] | .url | select(. as $u | any(reach($u)[]; . == $u))] as $cycle
| def in_cycle: . as $u | any($cycle[]; . == $u);

# 나머지 열린 이슈를 시작 묶음(layer)이나 기다림 묶음(wait: 각 이슈가 기다리는 것)에 넣는다.
  def step:
    reduce $open[] as $n (.;
      . as $st
      | if $st.layer[$n.url] != null or $st.wait[$n.url] != null or ($n.url | in_cycle) then .
        else ($n | open_outside) as $ob | ($n | open_inside) as $ib
        | if ($ob | length) > 0 then .wait[$n.url] = $ob
          elif any($ib[]; $st.wait[.] != null) then .wait[$n.url] = [$ib[] | select($st.wait[.] != null) | by_url(.).label]
          elif all($ib[]; $st.layer[.] != null) then .layer[$n.url] = (([$ib[] | $st.layer[.]] | max // 0) + 1)
          else . end
        end);
  def settle: step as $next | if $next == . then . else $next | settle end;
({layer: {}, wait: {}} | settle) as $placed

# 남은 열린 이슈 가운데 순환 밖의 것은 순환에 막혀 있다.
| [$open[] | select($placed.layer[.url] == null and $placed.wait[.url] == null and (.url | in_cycle | not)) | .url] as $rest
| def in_rest: . as $u | any($rest[]; . == $u);

([$placed.layer[]] | max // 0) as $layers
| [ (range(1; $layers + 1) as $k
      | {id: "start-\($k)", name: (if $k == 1 then "시작 묶음 1 (지금 시작할 수 있음)" else "시작 묶음 \($k)" end),
         issues: [$open[] | select($placed.layer[.url] == $k)]}),
    {id: "waiting-outside", name: "밖을 기다림", issues: [$open[] | select($placed.wait[.url] != null) | .waits = $placed.wait[.url]]},
    {id: "cycle", name: "막는 관계의 순환", issues: [$open[] | select(.url | in_cycle)]},
    {id: "blocked-by-cycle", name: "순환에 막힘", issues: [$open[] | select(.url | in_rest)]}
  ] | map(select(.issues | length > 0)) as $groups

| ([$nodes[].blockers[] | select(.outside)] | unique_by(.url)) as $outside_boxes
| [ (if ($outside_boxes | length) > 0 then {name: "에픽 밖", boxes: ($outside_boxes | map(. + {kind: "outside"}))} else empty end),
    ([$nodes[] | select(.state != "OPEN")] | if length > 0 then {name: "닫힘", boxes: map(. + {kind: "sub"})} else empty end),
    ($groups[] | {name, boxes: (.issues | map(. + {kind: "sub"}))})
  ] as $columns

| [$nodes[] as $n | $n.blockers[]
    | {from: .label, to: $n.label, from_url: .url, to_url: $n.url,
       kind: (if .state != "OPEN" then "done" elif .outside then "outside"
              elif .url as $b | any(reach($b)[]; . == $n.url) then "cycle" else "" end)}] as $arrows

| {epic: {label: ($epic | issue_label), title: $epic.title, url: $epic.url},
   groups: $groups, columns: $columns, arrows: $arrows,
   cycle: [$cycle[] | by_url(.).label]}
'

# 모델을 인라인 SVG 와 글 목록이 있는 HTML 로 그린다.
# shellcheck disable=SC2016
HTML_JQ='
def esc: tostring | @html;
def short: if length > 34 then .[0:33] + "…" else . end;
240 as $w | 60 as $h | 80 as $gap | 18 as $vgap | 60 as $left | 56 as $top
| . as $m
| ([$m.columns | to_entries[] | .key as $c | .value.boxes | to_entries[]
     | {key: .value.url, value: {x: ($left + $c * ($w + $gap)), y: ($top + .key * ($h + $vgap))}}] | from_entries) as $pos
| ([$m.columns[] | .boxes | length] | max // 1) as $rows
| ($left * 2 + ($m.columns | length) * ($w + $gap) - $gap) as $width
| ($top + $rows * ($h + $vgap) + 40) as $height
| def box: $pos[.url] as $p
    | (if .state == "OPEN" then "open" else "closed" end) as $state
    | (if .kind == "outside" then " outside" else "" end) as $out
    | (if .state == "OPEN" then "열림" else "닫힘" end) as $state_text
    | "<g class=\"box \($state)\($out)\" data-issue=\"\(.label | esc)\"><title>\(.label | esc) \(.title | esc)</title>"
      + "<rect x=\"\($p.x)\" y=\"\($p.y)\" width=\"\($w)\" height=\"\($h)\" rx=\"8\"/>"
      + "<text x=\"\($p.x + 12)\" y=\"\($p.y + 23)\" class=\"num\">\(.label | esc) · \($state_text)\(if .kind == "outside" then " · 에픽 밖" else "" end)</text>"
      + "<text x=\"\($p.x + 12)\" y=\"\($p.y + 44)\">\(.title | short | esc)</text></g>";
  # 바로 다음 열: 오른쪽 변에서 왼쪽 변으로. 더 오른쪽: 아래 변에서 아래 변으로, 사이의 상자 밑으로 지난다.
  # 같은 열: 왼쪽 변 바깥으로 휘어진다. 거꾸로(순환): 위로 돌아간다.
  def arrow: $pos[.from_url] as $a | $pos[.to_url] as $b
    | ($a.y + $h / 2) as $y1 | ($b.y + $h / 2) as $y2
    | (if $b.x - $a.x == $w + $gap then [$a.x + $w, $y1, $b.x, $y2, [$a.x + $w + 40, $y1, $b.x - 40, $y2]]
       elif $b.x > $a.x then ([$a.y, $b.y] | max + $h + $vgap / 2 + 14) as $dip
         | [$a.x + $w / 2, $a.y + $h, $b.x + $w / 2, $b.y + $h, [$a.x + $w / 2, $dip, $b.x + $w / 2, $dip]]
       elif $b.x == $a.x then ((($y2 - $y1) | fabs) / 4 + 20) as $bend | [$a.x, $y1, $b.x, $y2, [$a.x - $bend, $y1, $b.x - $bend, $y2]]
       else [$a.x + $w, $y1, $b.x, $y2, [$a.x + $w + 60, $y1 - 50, $b.x - 60, $y2 - 50]] end) as [$x1, $sy, $x2, $ty, $c]
    | "<path class=\"arrow\(if .kind == "" then "" else " " + .kind end)\" data-from=\"\(.from | esc)\" data-to=\"\(.to | esc)\""
      + " d=\"M\($x1) \($sy) C\($c[0]) \($c[1]), \($c[2]) \($c[3]), \($x2) \($ty)\" marker-end=\"url(#head)\"/>";
"<!doctype html>
<html lang=\"ko\">
<head>
<meta charset=\"utf-8\">
<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">
<title>이슈 순서 \($m.epic.label | esc)</title>
<style>
:root { --bg: #ffffff; --fg: #1f2328; --muted: #656d76; --box: #f6f8fa; --line: #8c959f; --open: #1a7f37; --closed: #8250df; --outside: #9a6700; --cycle: #cf222e; }
@media (prefers-color-scheme: dark) { :root { --bg: #0d1117; --fg: #e6edf3; --muted: #8d96a0; --box: #161b22; --line: #6e7681; --open: #3fb950; --closed: #a371f7; --outside: #d29922; --cycle: #f85149; } }
body { margin: 0; padding: 16px; background: var(--bg); color: var(--fg); font: 14px/1.5 -apple-system, \"Segoe UI\", Helvetica, Arial, sans-serif; }
h1 { font-size: 20px; margin: 0 0 4px; } h2 { font-size: 16px; margin: 24px 0 8px; }
a { color: inherit; } .muted { color: var(--muted); }
.cycle-warning { color: var(--cycle); font-weight: 600; }
.diagram { overflow-x: auto; border: 1px solid var(--line); border-radius: 8px; margin-top: 16px; }
svg text { fill: var(--fg); font-size: 13px; } svg text.num { font-weight: 600; } svg text.col { fill: var(--muted); font-weight: 600; }
.box rect { fill: var(--box); stroke: var(--open); stroke-width: 2; }
.box.closed rect { stroke: var(--closed); stroke-dasharray: 5 3; opacity: .8; }
.box.outside rect { stroke: var(--outside); }
.arrow { fill: none; stroke: var(--line); stroke-width: 1.6; }
.arrow.done { stroke-dasharray: 4 4; opacity: .7; } .arrow.outside { stroke: var(--outside); } .arrow.cycle { stroke: var(--cycle); stroke-width: 2.4; }
#head path { fill: var(--line); }
ul { margin: 4px 0 12px; padding-left: 20px; }
</style>
</head>
<body>
<h1>이슈 순서: <a href=\"\($m.epic.url | esc)\">\($m.epic.label | esc)</a> \($m.epic.title | esc)</h1>
<p class=\"muted\">상자는 하위 이슈, 화살표는 막는 이슈에서 막히는 이슈로 간다. 점선은 닫힌 것. 왼쪽 열부터 시작하는 순서다.</p>
\(if ($m.cycle | length) > 0 then "<p class=\"cycle-warning\">막는 관계의 순환: \($m.cycle | join(" ") | esc). 막는 관계를 하나 지우기 전에는 이 이슈들을 시작할 수 없다.</p>" else "" end)
<div class=\"diagram\"><svg xmlns=\"http://www.w3.org/2000/svg\" width=\"\($width)\" height=\"\($height)\" viewBox=\"0 0 \($width) \($height)\" role=\"img\" aria-label=\"하위 이슈와 막는 관계: \($m.epic.label | esc)\">
<defs><marker id=\"head\" viewBox=\"0 0 10 10\" refX=\"9\" refY=\"5\" markerWidth=\"8\" markerHeight=\"8\" orient=\"auto-start-reverse\"><path d=\"M0 0 L10 5 L0 10 z\"/></marker></defs>
\([$m.columns | to_entries[] | "<text class=\"col\" x=\"\($left + .key * ($w + $gap))\" y=\"\($top - 18)\">\(.value.name | esc)</text>"] | join("\n"))
\([$m.arrows[] | arrow] | join("\n"))
\([$m.columns[].boxes[] | box] | join("\n"))
</svg></div>
<h2>시작 묶음</h2>
\(if ($m.groups | length) == 0 then "<p>열린 하위 이슈가 없다.</p>" else "" end)
\([$m.groups[] as $g | "<h3>\($g.name | esc)</h3>\n<ul>\n" + ([$g.issues[] | "<li data-group=\"\($g.id)\" data-issue=\"\(.label | esc)\">\(.label | esc) \(.title | esc)\(if .waits then " — 기다리는 이슈: \(.waits | join(", ") | esc)" else "" end)</li>"] | join("\n")) + "\n</ul>"] | join("\n"))
<h2>막는 관계</h2>
<ul>
\(if ($m.arrows | length) == 0 then "<li>없음</li>" else [$m.arrows[] | "<li>\(.from | esc) → \(.to | esc)\(if .kind == "done" then " (닫힘)" elif .kind == "outside" then " (에픽 밖)" elif .kind == "cycle" then " (순환)" else "" end)</li>"] | join("\n") end)
</ul>
<script type=\"application/json\" id=\"graph-data\">\($m | tojson | gsub("<"; "\\u003c"))</script>
</body>
</html>"
'

model=$(jq -n --argjson epic "$epic_json" --argjson subs "$subs_json" "$MODEL_JQ")
jq -r "$HTML_JQ" <<<"$model" >"$OUTPUT"
echo "$OUTPUT"

cycle=$(jq -r '.cycle | join(" ")' <<<"$model")
if [[ -n "$cycle" ]]; then
  echo "에픽 #$EPIC 의 막는 관계가 순환한다: $cycle" >&2
  exit 1
fi
