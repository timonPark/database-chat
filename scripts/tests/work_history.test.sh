#!/usr/bin/env bash
# scripts/work_history.sh 의 테스트. 기록 파일은 임시 폴더에 만든다.
# 돌리기 (저장소 루트에서): scripts/tests/work_history.test.sh
set -u

SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/work_history.sh"
WORK_HISTORY_DIR=$(mktemp -d)
export WORK_HISTORY_DIR
trap 'rm -rf "$WORK_HISTORY_DIR"' EXIT
RECORD="$WORK_HISTORY_DIR/0007-search-sort.md"
TODAY=$(date '+%Y-%m-%d')
passed=0
failed=0

reset_record() {
  cat >"$RECORD" <<'EOF'
# #7 검색 결과 정렬

| 항목 | 값 |
|---|---|
| 이슈 | https://example.invalid/issues/7 |
| 이슈 카테고리 | |
| 완료 시간 | |
| PR | |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|
| 2026-12-09 10:00 | 질문의 답 대기 | 2026-12-09 10:05 |

## 이력

### 2026-12-09 09:00 before 1. 이슈 식별자 받기

7번.

### 2026-12-09 11:00 FEAT 4. 리뷰 검증

| 지적한 도구 | 파일:줄 | 내용 | 판정 | 확인한 것 / 부적합 이유 |
|---|---|---|---|---|
| Codex | a.py:1 | 내용 | 적합 | |
EOF
  ORIGINAL=$(cat "$RECORD")
}

check() {
  if eval "$2"; then
    passed=$((passed + 1))
  else
    failed=$((failed + 1))
    echo "실패: $1" >&2
  fi
}

history_part() { sed -n '/^## 이력$/,$p' "$1"; }

reset_record
"$SCRIPT" append 7 "after 1. 테스트·검사 통과" - <<<$'\n모두 통과.\n'
text=$(cat "$RECORD")
check "append 는 앞의 이력을 그대로 두고 맨 아래에 덧붙인다" \
  '[[ "$text" == "$ORIGINAL"$'"'"'\n\n### '"'"'"$TODAY"* ]] && [[ "$text" == *$'"'"' after 1. 테스트·검사 통과\n\n모두 통과.'"'"' ]]'

reset_record
"$SCRIPT" pause 7 "after 3. PR 확인 대기"
check "pause 는 중단 표의 마지막 줄 다음에 줄을 더한다" \
  'grep -A1 "| 2026-12-09 10:05 |$" "$RECORD" | tail -1 | grep -q "^| $TODAY [0-9:]* | after 3. PR 확인 대기 | |$"'
check "pause 는 이력을 건드리지 않는다" \
  '[[ "$(history_part "$RECORD")" == "$(history_part <(echo "$ORIGINAL"))" ]]'

"$SCRIPT" resume 7
check "resume 은 재개 시간이 빈 마지막 중단 줄을 채운다" \
  'grep -q "^| $TODAY [0-9:]* | after 3. PR 확인 대기 | $TODAY [0-9:]* |$" "$RECORD"'
check "resume 은 이력 안의 다른 표를 건드리지 않는다" \
  'grep -q "^| Codex | a.py:1 | 내용 | 적합 | |$" "$RECORD"'

reset_record
check "열린 중단 줄이 없으면 resume 은 실패한다" \
  '! "$SCRIPT" resume 7 2>/dev/null && [[ "$(cat "$RECORD")" == "$ORIGINAL" ]]'
check "resume 실패 메시지" '"$SCRIPT" resume 7 2>&1 | grep -q "재개 시간이 빈 중단"'

reset_record
"$SCRIPT" set 7 PR "https://example.invalid/pull/9"
check "set 은 머리말의 빈 칸을 채운다" \
  'grep -q "^| PR | https://example.invalid/pull/9 |$" "$RECORD" && grep -q "^| 완료 시간 | |$" "$RECORD"'

"$SCRIPT" set 7 "이슈 카테고리" FEAT
check "set 은 채워진 칸을 바꾸지 않는다" \
  '"$SCRIPT" set 7 "이슈 카테고리" FIX 2>&1 | grep -q "이미 채워져" && grep -q "^| 이슈 카테고리 | FEAT |$" "$RECORD"'
check "set 은 세 칸 밖은 채우지 않는다" \
  '"$SCRIPT" set 7 "이슈" x 2>&1 | grep -q "채울 수 있는 칸"'

reset_record
body="$WORK_HISTORY_DIR/body.txt"
printf '본문 한 줄.\n' >"$body"
"$SCRIPT" pause 7 "질문의 답 대기" && "$SCRIPT" resume 7 \
  && "$SCRIPT" set 7 "완료 시간" "$TODAY 18:30" && "$SCRIPT" append 7 "after 6. 최종 기록" "$body"
check "명령줄에서 번호로 기록을 찾아 차례로 고친다" \
  '[[ $(grep -c "| 질문의 답 대기 |" "$RECORD") == 2 ]] && grep -q "^| 완료 시간 | $TODAY 18:30 |$" "$RECORD" && [[ "$(tail -3 "$RECORD")" == *" after 6. 최종 기록"$'"'"'\n\n본문 한 줄.'"'"' ]]'

check "기록이 없는 번호는 실패를 알린다" \
  '"$SCRIPT" resume 8 2>&1 | grep -q "#8 의 기록 파일이 없다"'

NEW="$WORK_HISTORY_DIR/0012-search-filter.md"
"$SCRIPT" new 12 search-filter '검색 | 필터 & "정렬" \1' https://example.invalid/issues/12
check "new 는 양식대로 기록을 만든다" \
  '[[ "$(sed -n 1,12p "$NEW")" == "# #12 검색 | 필터 & \"정렬\" \\1"$'"'"'\n\n| 항목 | 값 |\n|---|---|\n| 이슈 | https://example.invalid/issues/12 |\n| 브랜치 | issue/12-search-filter |\n| 이슈 카테고리 | |\n'"'"'"| 시작 시간 | $TODAY "* ]] && grep -q "^| 시작 시간 | $TODAY [0-9][0-9]:[0-9][0-9] |$" "$NEW" && [[ "$(sed -n 8,18p "$NEW")" == *$'"'"' |\n| 완료 시간 | |\n| PR | |\n\n## 중단\n\n| 중단 시간 | 중단 사유 | 재개 시간 |\n|---|---|---|\n\n## 이력'"'"' ]]'
"$SCRIPT" set 12 PR https://example.invalid/pull/13 && "$SCRIPT" pause 12 "질문의 답 대기" && "$SCRIPT" resume 12 \
  && "$SCRIPT" append 12 "before 1. 이슈 식별자 받기" - <<<"12번."
check "new 로 만든 기록에 set, pause, resume, append 가 돈다" \
  'grep -q "^| PR | https://example.invalid/pull/13 |$" "$NEW" && grep -q "^| $TODAY [0-9:]* | 질문의 답 대기 | $TODAY [0-9:]* |$" "$NEW" && [[ "$(tail -1 "$NEW")" == "12번." ]]'

# new 가 0 아닌 코드로 끝나고, 메시지에 $1 이 있으며, 13번 기록이 생기지 않았는지 본다.
new_fails() {
  local want="$1" out
  shift
  out=$("$SCRIPT" new "$@" 2>&1) && return 1
  [[ "$out" == *"$want"* ]] && [[ -z "$(ls "$WORK_HISTORY_DIR" | grep "^0013")" ]]
}

BEFORE=$(cat "$NEW")
check "기록이 이미 있으면 new 는 실패하고 파일을 그대로 둔다" \
  '! out=$("$SCRIPT" new 12 other-name "다른 제목" x 2>&1) && [[ "$out" == *"#12 의 기록 파일이 이미 있다"* ]] && [[ "$(cat "$NEW")" == "$BEFORE" ]] && [[ ! -e "$WORK_HISTORY_DIR/0012-other-name.md" ]]'
check "new 는 소문자·숫자·- 밖의 영문 이름을 받지 않는다" \
  'new_fails "영문 이름" 13 Search_Sort "제목" x && new_fails "영문 이름" 13 "a/b" "제목" x'
check "new 는 숫자가 아닌 번호를 받지 않는다" \
  'new_fails "이슈 번호는 숫자다" abc search-sort "제목" x'
check "new 는 빈 제목이나 빈 주소를 받지 않는다" \
  'new_fails "사용법" 13 search-sort "" x && new_fails "사용법" 13 search-sort "제목" ""'
check "new 는 여러 줄 제목과 빈칸·| 가 든 주소를 받지 않는다" \
  'new_fails "한 줄" 13 search-sort $'"'"'제목\n둘째 줄'"'"' x && new_fails "이슈 주소" 13 search-sort "제목" "a|b" && new_fails "이슈 주소" 13 search-sort "제목" "a b"'
check "new 는 인자가 모자라면 사용법을 알린다" \
  'new_fails "사용법" 13 search-sort "제목"'

# 단계마다 항목 하나: append 가 각 제목을 거부하고, 제목과 까닭을 알리고, 기록을 그대로 두는지 본다.
joined_steps_fail() {
  local title out
  for title in "$@"; do
    reset_record
    if out=$("$SCRIPT" append 7 "$title" - <<<"본문." 2>&1) || [[ "$out" != *"$title"* || "$out" != *"단계마다 항목을 따로"* ]] \
      || [[ "$(cat "$RECORD")" != "$ORIGINAL" ]]; then
      echo "  거부되지 않았다: $title" >&2
      return 1
    fi
  done
}
# append 가 각 제목을 받는지 본다: 항목이 기록의 맨 아래에 있다.
titles_pass() {
  local title
  for title in "$@"; do
    reset_record
    if ! "$SCRIPT" append 7 "$title" - <<<"본문." || [[ "$(tail -3 "$RECORD")" != "### $TODAY "*" $title"$'\n\n본문.' ]]; then
      echo "  받지 않았다: $title" >&2
      return 1
    fi
  done
}

check "append 는 - 로 묶은 단계를 받지 않는다" 'joined_steps_fail "before 1-5. 받기와 읽기"'
check "append 는 – 로 묶은 단계를 받지 않는다" 'joined_steps_fail "before 7–9. 카테고리, 과거 기록, 계획"'
check "append 는 ~ 로 묶은 단계를 받지 않는다" 'joined_steps_fail "before 7~9. 카테고리, 과거 기록, 계획"'
check "append 는 쉼표로 묶은 단계를 받지 않는다" 'joined_steps_fail "before 7, 8. 카테고리, 과거 기록"'
check "append 는 and 로 묶은 단계를 받지 않는다" 'joined_steps_fail "before 7 and 8. 카테고리, 과거 기록"'
check "append 는 과, 와, 및 으로 묶은 단계를 받지 않는다" \
  'joined_steps_fail "before 7과 8. 카테고리" "before 2와 3. 읽기" "before 7 및 8. 카테고리" "DOCS 1과 after 1. 문서 작성"'
check "append 는 구간이 다른 단계를 · 로 묶어도 받지 않는다" 'joined_steps_fail "DOCS 1 · after 1. 문서 작성 · 검사"'
check "append 는 마침표가 없는 제목에서도 묶은 단계를 받지 않는다" 'joined_steps_fail "before 1-5 받기"'
check "append 는 &, /, to 로 묶은 단계를 받지 않는다" \
  'joined_steps_fail "before 7 & 8. 카테고리" "before 7/8. 카테고리" "before 7 to 9. 카테고리"'
check "append 는 두 자리 번호, 다른 띄어쓰기와 대소문자, 여러 개를 묶은 것도 받지 않는다" \
  'joined_steps_fail "before 9-10. 계획" "after 3 - 4. 리뷰" "After 3-4. 리뷰" "before 7, 8, and 9. 계획" "FEAT 5 and FEAT 6. 검증, 반영"'
check "append 는 단계 번호가 하나인 제목을 받는다" \
  'titles_pass "before 6. 브레인스토밍" "DOCS 1. 문서 작성" "after 2. 커밋 · 푸시 · PR"'
check "append 는 단계 번호가 없는 제목을 받는다" \
  'titles_pass "바로잡음" "2026-12-22 기록 바로잡음" "Notes after 2026-12-22" "#12, #13 과 충돌"'
check "append 는 단계 번호 하나에 더 긴 숫자가 이어진 제목을 받는다" 'titles_pass "after 2 - 2026-12-22 다시"'
check "append 는 첫 마침표 뒤의 - 와 숫자를 받는다" \
  'titles_pass "after 6. 최종 기록 (바로잡음)" "after 2. 커밋 · 푸시 · PR - 재시도 2-3" "after 1. before 7-9 의 검사"'
reset_record
printf '\n### 2026-12-09 12:00 before 7-9. 카테고리, 과거 기록, 계획\n\n예전.\n' >>"$RECORD"
OLD_TITLE_TEXT=$(cat "$RECORD")
"$SCRIPT" append 7 "after 1. 테스트·검사 통과" - <<<"본문."
check "append 는 여러 단계를 묶은 항목이 이미 있는 기록에도 덧붙인다" \
  '[[ "$(cat "$RECORD")" == "$OLD_TITLE_TEXT"$'"'"'\n\n### '"'"'"$TODAY "*" after 1. 테스트·검사 통과"$'"'"'\n\n본문.'"'"' ]]'

echo "$passed passed, $failed failed"
((failed == 0))
