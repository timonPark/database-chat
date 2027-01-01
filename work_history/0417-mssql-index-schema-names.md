# #417 [Windows] MSSQL 앱의 테이블 목록에서 스키마 이름이 빠지면 바로잡기

| 항목 | 값 |
|---|---|
| 이슈 | https://github.com/timonPark/database-chat/issues/417 |
| 브랜치 | issue/417-mssql-index-schema-names |
| 이슈 카테고리 | FIX |
| 시작 시간 | 2027-01-01 19:52 |
| 완료 시간 | |
| PR | |

## 중단

| 중단 시간 | 중단 사유 | 재개 시간 |
|---|---|---|

## 이력

### 2027-01-01 19:52 before 1. 이슈 식별자 받기

#417. 사용자: "417 처리해".

### 2027-01-01 19:52 before 6. 브레인스토밍

여쭐 것 없음. 목록을 채우는 `fillMissingNames` 는 MongoDB 앱도 쓰고 컬렉션 이름에는 점이 들 수 있어(`fs.files`) 거기에 넣지 않는다. MSSQL 앱 셋만 쓰는 공유 폴더(`templates/shared/windows/mssql/`)에 `restoreSchemaNames(file: string, names: string[]): void` 를 두고, 채우기 바로 앞에서 부른다. 다른 DB 의 앱은 바뀌지 않는다.
공백이 든 이름은 `nameOf` 가 공백을 빼므로 DB 의 이름을 따로 넘긴다.

### 2027-01-01 19:52 FIX 1. 버그 재현 대기

흉내 CLI 가 스키마를 뺀 목록을 답하는 `scripts/tests/windows-mssql-index-names.test.mjs` 를 쓰고 고치기 전 코드에서 돌렸다: 12건 가운데 6 실패(스키마를 모두 뺀 답, 섞인 답이 앱 셋에서), 6 통과. 테스트로 재현해 멈추지 않았다.

### 2027-01-01 19:52 FIX 2. 코드 수정

`restore-schema-names.ts` 를 더하고 MSSQL 앱 셋의 `generate-schema.ts` 가 부른다. 같은 테스트 12건 통과, 건너뜀 0.
