#!/usr/bin/env bash
# GitHub 프로젝트에서 이슈 하나의 상태를 바꾼다. 칸반보드, WBS, 대시보드가 이 값으로 그려진다.
# 사용: scripts/project-status.sh <이슈 번호> todo <시작일> <마감일>
#       scripts/project-status.sh <이슈 번호> in-progress
#       scripts/project-status.sh <이슈 번호> done
#   todo         프로젝트에 넣고 Todo 로 두며, 계획한 시작일과 마감일(YYYY-MM-DD)을 채운다
#   in-progress  In Progress 로 바꾸고, 실제 시작일이 비어 있으면 오늘로 채운다
#   done         Done 으로 바꾸고 실제 완료일을 오늘로 채운다
#
# 프로젝트는 "GitHub 프로젝트" 설정에서 읽는다: CLAUDE.md 의 설정 표에 적은 프로젝트 주소다.
set -euo pipefail

# 설정의 행 이름과, 프로젝트를 쓰지 않을 때의 값. CLAUDE-snippet.md 가 적는 그대로다.
SETTING="GitHub 프로젝트"
NONE="없음"
# 이 스크립트가 있는 저장소의 CLAUDE.md. 현재 폴더가 어디든 같다. CLAUDE.md 가 가져오는 파일은 읽지 않는다.
SETTINGS_FILE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/CLAUDE.md"
URL_FORM='https://github.com/users/<소유자>/projects/<번호> 또는 https://github.com/orgs/<소유자>/projects/<번호>'

# 프로젝트의 날짜 필드 이름. README.md 의 설치 단계가 이 이름으로 만든다.
START_FIELD="시작일"
TARGET_FIELD="마감일"
ACTUAL_START_FIELD="실제 시작일"
ACTUAL_FINISH_FIELD="실제 완료일"

no_project() {
  echo "$1" >&2
  echo "$SETTINGS_FILE 의 \"$SETTING\" 설정에는 프로젝트 주소를 적는다: $URL_FORM" >&2
  exit 2
}

# 표의 "GitHub 프로젝트" 행 가운데 프로젝트 주소가 있는 첫 행에서 OWNER 와 PROJECT_NUMBER 를 채운다.
# 번호 뒤에 붙은 것(보기, 쿼리)은 읽지 않는다. 그런 행이 없으면 gh 를 부르기 전에 실패한다.
read_project() {
  local line value found=()
  local row="^[[:space:]]*\|[[:space:]]*${SETTING}[[:space:]]*\|[[:space:]]*(.*[^[:space:]|])?[[:space:]|]*\$"
  local url='https://github\.com/(users|orgs)/([A-Za-z0-9_-]+)/projects/([0-9]+)'
  [[ -f "$SETTINGS_FILE" ]] || no_project "GitHub 프로젝트를 읽을 $SETTINGS_FILE 이 없다"
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ "$line" =~ $row ]] || continue
    value="${BASH_REMATCH[1]:-}"
    if [[ "$value" =~ $url ]]; then
      OWNER="${BASH_REMATCH[2]}"
      PROJECT_NUMBER="${BASH_REMATCH[3]}"
      return
    fi
    found+=("${value:-(빈 칸)}")
  done <"$SETTINGS_FILE"
  ((${#found[@]} > 0)) || no_project "$SETTINGS_FILE 의 표에 \"$SETTING\" 행이 없다"
  for value in "${found[@]}"; do
    if [[ "${value//\`/}" == "$NONE" ]]; then
      no_project "\"$SETTING\" 설정이 \`$NONE\` 이다: 이 저장소는 GitHub 프로젝트를 쓰지 않으므로 scripts/project-status.sh 가 바꿀 것이 없다. 이 호출은 건너뛴다"
    fi
  done
  no_project "\"$SETTING\" 설정에 프로젝트 주소가 없다: $(printf '%s\n' "${found[@]}")"
}
read_project

status_name() {
  case "$1" in
    todo) echo "Todo" ;;
    in-progress) echo "In Progress" ;;
    done) echo "Done" ;;
    *) echo "상태는 todo, in-progress, done 중 하나다: $1" >&2; exit 2 ;;
  esac
}

field_id() {
  jq -r --arg name "$1" '.fields[] | select(.name == $name) | .id' <<<"$FIELDS"
}

# 명령에 필요한 필드가 없으면 아무것도 바꾸기 전에 실패하고, 프로젝트에 있는 필드를 알린다.
require_fields() {
  local name missing=()
  for name in "$@"; do
    [[ -n "$(field_id "$name")" ]] || missing+=("$name")
  done
  if ((${#missing[@]} > 0)); then
    echo "프로젝트에 필드가 없다: $(printf "'%s' " "${missing[@]}")" >&2
    echo "프로젝트에 있는 필드: $(jq -r '[.fields[].name] | join(", ")' <<<"$FIELDS")" >&2
    echo "README.md 의 설치 단계대로 필드를 만들거나 이름을 바꾼다" >&2
    exit 2
  fi
}

# Status 필드에 이 이름의 선택지가 없으면 아무것도 바꾸기 전에 실패한다.
require_status_option() {
  if [[ -z "$(status_option_id "$1")" ]]; then
    echo "Status 선택지가 없다: '$1'" >&2
    echo "프로젝트에 있는 Status 선택지: $(jq -r '[.fields[] | select(.name == "Status") | .options[]?.name] | join(", ")' <<<"$FIELDS")" >&2
    exit 2
  fi
}

status_option_id() {
  jq -r --arg name "$1" '.fields[] | select(.name == "Status") | .options[] | select(.name == $name) | .id' <<<"$FIELDS"
}

add_issue_to_project() {
  local issue_url
  issue_url="$(gh issue view "$1" --json url --jq .url)"
  gh project item-add "$PROJECT_NUMBER" --owner "$OWNER" --url "$issue_url" --format json --jq .id
}

set_status() {
  gh project item-edit --id "$ITEM_ID" --project-id "$PROJECT_ID" \
    --field-id "$(field_id Status)" --single-select-option-id "$(status_option_id "$1")" >/dev/null
}

set_date() {
  gh project item-edit --id "$ITEM_ID" --project-id "$PROJECT_ID" \
    --field-id "$(field_id "$1")" --date "$2" >/dev/null
}

today() {
  date '+%Y-%m-%d'
}

require_planned_dates() {
  local date_pattern='^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
  if [[ ! "${1:-}" =~ $date_pattern || ! "${2:-}" =~ $date_pattern || "$1" > "$2" ]]; then
    echo "todo 에는 시작일과 마감일을 YYYY-MM-DD 로 주고, 시작일이 마감일보다 늦지 않아야 한다" >&2
    exit 2
  fi
}

date_value() {
  gh api graphql -f id="$ITEM_ID" -f name="$1" --jq '.data.node.fieldValueByName.date // ""' -f query='
    query($id: ID!, $name: String!) { node(id: $id) { ... on ProjectV2Item {
      fieldValueByName(name: $name) { ... on ProjectV2ItemFieldDateValue { date } } } } }'
}

main() {
  local issue_number="$1" status
  status="$(status_name "$2")"
  if [[ "$2" == "todo" ]]; then require_planned_dates "${3:-}" "${4:-}"; fi
  FIELDS="$(gh project field-list "$PROJECT_NUMBER" --owner "$OWNER" --limit 100 --format json)"
  case "$2" in
    todo) require_fields Status "$START_FIELD" "$TARGET_FIELD" ;;
    in-progress) require_fields Status "$ACTUAL_START_FIELD" ;;
    done) require_fields Status "$ACTUAL_FINISH_FIELD" ;;
  esac
  require_status_option "$status"
  PROJECT_ID="$(gh project view "$PROJECT_NUMBER" --owner "$OWNER" --format json --jq .id)"
  ITEM_ID="$(add_issue_to_project "$issue_number")"
  set_status "$status"
  if [[ "$2" == "todo" ]]; then set_date "$START_FIELD" "$3"; set_date "$TARGET_FIELD" "$4"; fi
  if [[ "$2" == "in-progress" && -z "$(date_value "$ACTUAL_START_FIELD")" ]]; then set_date "$ACTUAL_START_FIELD" "$(today)"; fi
  if [[ "$2" == "done" ]]; then set_date "$ACTUAL_FINISH_FIELD" "$(today)"; fi
  echo "#$issue_number → $status"
}

if [[ $# -ne 2 && $# -ne 4 ]]; then
  echo "사용: scripts/project-status.sh <이슈 번호> <todo <시작일> <마감일>|in-progress|done>" >&2
  exit 2
fi
main "$@"
