# oracle 테스트케이스 — HR

> 이 파일은 `cases/oracle.json` 에서 생성됩니다 (`node docs/test-cases/run-cases.mjs --db oracle --list`). 직접 수정하지 말고 JSON 을 고친 뒤 다시 생성하세요.

- 샘플 데이터: npm run seed → oracle/db-sample-schemas human_resources (HR 스키마), 접속 계정 hr / SERVICE FREEPDB1
- 테이블: `COUNTRIES`, `DEPARTMENTS`, `EMPLOYEES`, `JOBS`, `JOB_HISTORY`, `LOCATIONS`, `REGIONS`
- 자연어 케이스는 최대 조회 건수 500 으로 보냅니다 (`limit`)
- Oracle 은 따옴표 없는 식별자를 대문자로 저장하므로 결과 key 가 대문자(EMPLOYEE_ID)로 온다. 판정은 대소문자를 구분하지 않는다.
- SELECT 목록에 같은 이름의 컬럼이 두 번 나오면 node-oracledb 가 두 번째부터 key 를 FIRST_NAME_1, FIRST_NAME_2 … 로 바꾼다 (D-12 · D-13, #223).
- 스키마 파일 이름은 user_tables 기준 대문자 (tables/EMPLOYEES.md) — source 도 대문자

## 자연어 케이스 (`/chat`)

| ID | 구분 | 질문 | 예상 쿼리 | 기대 |
|---|---|---|---|---|
| TC-01 | 회귀 | 직원 목록 5명 보여줘 | `SELECT * FROM employees FETCH FIRST 5 ROWS ONLY` | `full` · 매칭 테이블 ⊂ {EMPLOYEES} · 5건 |
| TC-02 | 회귀 | 급여가 10000 이상인 직원 이름과 급여를 급여 높은 순으로 보여줘 | `SELECT first_name, last_name, salary FROM employees WHERE salary >= 10000 ORDER BY salary DESC` | `full` · FIRST_NAME→EMPLOYEES, SALARY→EMPLOYEES · 매칭 테이블 ⊂ {EMPLOYEES} · 19건 · 값 포함: Steven, King, 24000, Neena, Yang, 17000, Lex, Garcia, John, Singh, 14000, Karen, Partners, 13500, Michael, Martinez, 13000, Nancy, Gruenberg, 12008, Shelley, Higgins, Alberto, Errazuriz, 12000, Lisa, Ozer, 11500, Gerald, Cambrault, 11000, Ellen, Abel, Den, Li, Clara, Vishney, 10500, Eleni, Zlotkey, Janette, 10000, Sean, Tucker, Hermann, Brown, Harrison, Bloom |
| TC-03 | 회귀 · 서브쿼리 | 평균 급여보다 많이 받는 직원 보여줘 | `SELECT employee_id, first_name, last_name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees)` | `full` · 매칭 테이블 ⊂ {EMPLOYEES} · 51건 |
| TC-04 | JOIN | 직원 이름과 소속 부서명 보여줘 | `SELECT e.first_name, e.last_name, d.department_name FROM employees e JOIN departments d ON d.department_id = e.department_id` | `full` · FIRST_NAME→EMPLOYEES, DEPARTMENT_NAME→DEPARTMENTS · 매칭 테이블 ⊂ {EMPLOYEES, DEPARTMENTS} · 106 또는 107건 |
| TC-05 | JOIN (상대 컬럼만) | Seattle 에 있는 부서 이름을 도시와 같이 알려줘 | `SELECT d.department_name, l.city FROM locations l JOIN departments d ON d.location_id = l.location_id WHERE l.city = 'Seattle'` | `full` · DEPARTMENT_NAME→DEPARTMENTS · 매칭 테이블 ⊂ {DEPARTMENTS, LOCATIONS} · 21건 · 모든 행에 Seattle |
| TC-06 | JOIN | 직원 이름과 직무명 보여줘 | `SELECT e.first_name, e.last_name, j.job_title FROM employees e JOIN jobs j ON j.job_id = e.job_id` | `full` · FIRST_NAME→EMPLOYEES, JOB_TITLE→JOBS · 매칭 테이블 ⊂ {EMPLOYEES, JOBS} · 107건 |
| TC-07 | JOIN · 동명 컬럼 | 부서별 부서장 이름 보여줘 | `SELECT d.department_name, e.first_name, e.last_name FROM departments d JOIN employees e ON e.employee_id = d.manager_id` | `full` · DEPARTMENT_NAME→DEPARTMENTS, FIRST_NAME→EMPLOYEES · 매칭 테이블 ⊂ {DEPARTMENTS, EMPLOYEES} · 11 또는 27건 |
| TC-08 | JOIN (3개 테이블) | 부서명과 부서가 있는 도시, 국가 이름 보여줘 | `SELECT d.department_name, l.city, c.country_name FROM departments d JOIN locations l ON l.location_id = d.location_id JOIN countries c ON c.country_id = l.country_id` | `full` · DEPARTMENT_NAME→DEPARTMENTS, CITY→LOCATIONS, COUNTRY_NAME→COUNTRIES · 매칭 테이블 ⊂ {DEPARTMENTS, LOCATIONS, COUNTRIES} · 27건 |
| TC-09 | JOIN (셀프 조인) | 직원 이름과 그 직원의 매니저 이름 보여줘 | `SELECT e.first_name, e.last_name, m.first_name AS manager_first_name, m.last_name AS manager_last_name FROM employees e JOIN employees m ON m.employee_id = e.manager_id` | `full` · 매칭 테이블 ⊂ {EMPLOYEES} · 106 또는 107건 |
| TC-10 | JOIN | 직무 이력이 있는 직원의 이름, 시작일, 종료일, 직무 보여줘 | `SELECT e.first_name, e.last_name, h.start_date, h.end_date, h.job_id FROM job_history h JOIN employees e ON e.employee_id = h.employee_id` | `full` · START_DATE→JOB_HISTORY, FIRST_NAME→EMPLOYEES · 매칭 테이블 ⊂ {JOB_HISTORY, EMPLOYEES, JOBS} · 10건 · 값 포함: Neena, Yang, Lex, Garcia, Den, Li, Payam, Kaufling, Jonathon, Taylor, Jennifer, Whalen, Michael, Martinez |
| TC-11 | 집계 | 부서별 직원 수 알려줘 | `SELECT department_id, COUNT(*) AS employee_count FROM employees GROUP BY department_id` | `partial` · 매칭 테이블 ⊂ {EMPLOYEES, DEPARTMENTS} · 11 또는 12 또는 27건 · 값 포함: 45, 34 |
| TC-12 | 집계 · JOIN | 부서별 평균 급여를 높은 순으로 보여줘 | `SELECT d.department_name, AVG(e.salary) AS avg_salary FROM employees e JOIN departments d ON d.department_id = e.department_id GROUP BY d.department_name ORDER BY avg_salary DESC` | `partial` · DEPARTMENT_NAME→DEPARTMENTS · 매칭 테이블 ⊂ {EMPLOYEES, DEPARTMENTS} · 11 또는 27건 · 값 포함: Executive, Accounting, Public Relations |
| TC-13 | 결과 0건 | 급여가 100만 이상인 직원 이름 보여줘 | `SELECT first_name, last_name FROM employees WHERE salary >= 1000000` | `full` · 매칭 테이블 ⊂ {EMPLOYEES} · 0건 |

## 직접 쿼리 케이스 (API)

| ID | 구분 | 쿼리 | 기대 |
|---|---|---|---|
| D-01 | 따옴표 식별자 | `SELECT * FROM "EMPLOYEES" ORDER BY employee_id FETCH FIRST 5 ROWS ONLY` | `full` · 전 컬럼 source=EMPLOYEES · 5건 · 값 포함: Steven, King |
| D-02 | 스키마 접두사 | `SELECT * FROM hr.employees ORDER BY employee_id FETCH FIRST 5 ROWS ONLY` | `full` · 전 컬럼 source=EMPLOYEES · 5건 · 값 포함: Steven, King |
| D-03 | 소문자 참조 · 대문자 결과 | `SELECT e.employee_id, e.first_name, e.salary FROM employees e ORDER BY e.employee_id FETCH FIRST 5 ROWS ONLY` | `full` · EMPLOYEE_ID→EMPLOYEES, FIRST_NAME→EMPLOYEES, SALARY→EMPLOYEES · 5건 · 값 포함: Steven, 24000 |
| D-04 | JOIN alias.* | `SELECT d.* FROM employees e JOIN departments d ON d.department_id = e.department_id ORDER BY d.department_id, e.employee_id FETCH FIRST 5 ROWS ONLY` | `full` · 전 컬럼 source=DEPARTMENTS · 5건 · 값 포함: Administration |
| D-05 | JOIN · 동명 컬럼 | `SELECT d.department_name, d.manager_id, e.first_name FROM departments d JOIN employees e ON e.employee_id = d.manager_id` | `full` · DEPARTMENT_NAME→DEPARTMENTS, MANAGER_ID→DEPARTMENTS, FIRST_NAME→EMPLOYEES · 11건 · 값 포함: Public Relations, Hermann, Shipping, Adam, Finance, Nancy, Accounting, Shelley, Human Resources, Susan, IT, Alexander, Executive, Steven, Purchasing, Den, Marketing, Michael, Sales, John, Administration, Jennifer |
| D-06 | 컬럼 별칭 | `SELECT e.first_name AS given_name, j.job_title AS title FROM employees e JOIN jobs j ON j.job_id = e.job_id ORDER BY e.employee_id FETCH FIRST 5 ROWS ONLY` | `full` · GIVEN_NAME→EMPLOYEES, TITLE→JOBS · 5건 · 값 포함: Steven, President |
| D-07 | 콤마 조인 | `SELECT l.city, c.country_name FROM locations l, countries c WHERE c.country_id = l.country_id` | `full` · CITY→LOCATIONS, COUNTRY_NAME→COUNTRIES · 23건 · 값 포함: Sydney, Sao Paulo, Toronto, Whitehorse, Geneva, Bern, Beijing, Munich, London, Oxford, Stretford, Bombay, Roma, Venice, Tokyo, Hiroshima, Mexico City, Utrecht, Singapore, Southlake, South San Francisco, South Brunswick, Seattle |
| D-08 | ROWNUM 서브쿼리 | `SELECT * FROM (SELECT employee_id, first_name, salary FROM employees ORDER BY salary DESC) WHERE ROWNUM <= 5` | `full` · 전 컬럼 source=EMPLOYEES · 5건 · 값 포함: Steven, 24000 |
| D-09 | 집계 | `SELECT department_id, COUNT(*) AS employee_count FROM employees GROUP BY department_id` | `partial` · DEPARTMENT_ID→EMPLOYEES · 미매칭 [EMPLOYEE_COUNT] · 12건 · 값 포함: 3, 5, 6, 45, 34, 1, 2 |
| D-10 | 결과 0건 헤더 | `SELECT first_name, salary FROM employees WHERE 1 = 0` | `full` · 전 컬럼 source=EMPLOYEES · 헤더 [first_name, salary] · 0건 |
| D-11 | CTE | `WITH dept AS (SELECT department_id, department_name FROM departments) SELECT e.first_name, d.department_name FROM employees e JOIN dept d ON d.department_id = e.department_id ORDER BY d.department_id, e.employee_id FETCH FIRST 5 ROWS ONLY` | `full` · FIRST_NAME→EMPLOYEES, DEPARTMENT_NAME→DEPARTMENTS · 5건 · 값 포함: Jennifer, Administration · WITH 미허용 템플릿은 400 거부가 기대 결과 |
| D-12 | 동명 컬럼 중복 (셀프 조인) | `SELECT e.first_name, e.last_name, m.first_name, m.last_name FROM employees e JOIN employees m ON m.employee_id = e.manager_id ORDER BY e.employee_id FETCH FIRST 5 ROWS ONLY` | `full` · 전 컬럼 source=EMPLOYEES · 헤더 [FIRST_NAME, LAST_NAME, FIRST_NAME_1, LAST_NAME_1] · 5건 · 값 포함: Neena, Yang |
| D-13 | 동명 컬럼 중복 (다른 테이블) | `SELECT d.department_name, d.manager_id, e.manager_id FROM departments d JOIN employees e ON e.employee_id = d.manager_id` | `full` · DEPARTMENT_NAME→DEPARTMENTS, MANAGER_ID→DEPARTMENTS, MANAGER_ID_1→EMPLOYEES · 11건 · 값 포함: Executive, IT, Finance, Purchasing, Shipping, Sales, Administration, Marketing, Human Resources, Public Relations, Accounting |
