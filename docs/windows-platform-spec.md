# Windows 플랫폼 스펙

Windows 에서만 나타나는 플랫폼 특성과 그에 맞춰 코드에 반영해야 하는 규칙을 모아둔 문서. Mac/Linux 와 근본 동작이 다른 지점만 기록한다.

관련 문서:
- `templates/windows/claude-mongodb/` — Windows 레퍼런스 템플릿 (#144 이후 아키텍처, LLM 이 DB 결과 무접근). Mac 대응본은 `templates/mac/claude-mongodb/`
- `templates/windows/claude-mongodb/TROUBLESHOOTING.md` — 실제 발생한 버그 사후 기록(로그)

이 문서와 TROUBLESHOOTING 의 차이:
- 이 문서 = **스펙**: OS 특성 + 코드에서 지켜야 하는 규칙 (선행 지식)
- TROUBLESHOOTING = **사후 로그**: 실제 발생한 특정 버그 · 원인 · 조치 (사후 기록)

---

> **참고**: 이 문서 초안에는 "프로세스 인자 인코딩 (CP949)" 항목이 §1 으로 있었지만, #144 에서 아키텍처를 바꿔 **LLM 이 더 이상 curl 을 실행하지 않게 되어** 인코딩 문제가 근본에서 소멸했다. 서버가 LLM 텍스트 응답을 파싱해 직접 DB 를 조회하므로 curl 프로세스 경계 자체가 없어짐. 그래서 CP949 fallback 미들웨어 규칙은 폐기하고 아래 §1 부터 시작한다.

## 0. Mac 템플릿 → Windows 템플릿 변환 델타 (요약)

`templates/mac/claude-mongodb` 와 `templates/windows/claude-mongodb` 는 **같은 아키텍처** (LLM 은 쿼리 JSON 만 출력, 서버가 실행) 를 쓴다. OS 때문에 달라야 하는 것은 아래 7개 지점이다. 다른 조합 (LLM · DB) 의 Windows 템플릿을 만들 때는 해당 Mac 템플릿에 이 7개 델타만 그대로 얹으면 된다. 두 OS 가 함께 쓰는 파일은 `templates/shared/all/`, Windows 만의 `find-cli.ts` 와 화면 두 벌 (`sql/public/index.html`, `mongodb/public/index.html`) 은 `templates/shared/windows/` 에 있어 만들 때 합쳐진다. 그래서 해당 Mac 템플릿 폴더 (`templates/mac/<llm>-<db>/`) 를 복사해 시작한다. 공유 폴더에 있는 파일을 템플릿에도 두면 프로젝트가 만들어지지 않는다.

| # | 항목 | Mac | Windows | 자세히 |
|---|---|---|---|---|
| 1 | 추가 import | — | `import os from 'os'` · `import { fileURLToPath } from 'url'` · `import crypto from 'crypto'` | §2 |
| 2 | `__dirname` 파생 | `import.meta.dirname` 직접 사용 | `const __dirname = path.dirname(fileURLToPath(import.meta.url))` | §2 |
| 3 | LLM CLI 실행 파일 해결 | `spawn('claude', ...)` 문자열 그대로 | `scripts/find-cli.ts` 의 `findCli()` 로 찾은 파일을 실행 | §1 |
| 4 | 프롬프트 전달 | 시스템 프롬프트와 질문 모두 인자 | 시스템 프롬프트는 임시파일 write + `--system-prompt-file <path>` + close 시 cleanup, 질문(최근 대화 포함)은 표준 입력 | §2 |
| 5 | spawn 옵션 | 기본 (shell: false 가 default) | `{ shell: false, ... }` 명시 (인자 이스케이프 문제 방지 주석과 함께) | §1 |
| 6 | 포트 점유 해제 | \`\`\`ts\nexecSync('lsof -ti :3111')\n  .split('\\n')\n  .forEach(pid => process.kill(Number(pid), 'SIGKILL'))\n\`\`\` | \`\`\`ts\nexecSync('netstat -ano -p tcp')\n  .split('\\n')\n  .filter(l => l.includes('LISTENING') && l.match(RegExp))\n  .forEach(pid => execSync('taskkill /PID pid /F'))\n\`\`\` | §3 |
| 7 | 열려 있는 엑셀 파일 지우기 | — | `scripts/export-files.ts` 로 `EBUSY` · `EPERM` 을 받아 넘긴다 | §16 |

> **추가 필수 파일**: 위 7개 델타 외에 Windows 템플릿은 아래 파일을 반드시 포함해야 한다.
>
> | 파일 | 이유 | 자세히 |
> |---|---|---|
> | `scripts/find-cli.ts` | LLM CLI 의 실행 파일을 찾는다. `templates/shared/windows/common/` 에 한 벌이 있어 따로 넣지 않는다 | §1 |
> | `scripts/run-codex.ts`, `scripts/run-agy.ts` | `.env` 를 막는 인자와 CLI 실행. `templates/shared/windows/<llm>/` 에 한 벌씩 있어 따로 넣지 않는다 | §13 |
> | `scripts/generate-schema.ts` | Mac 의 `generate-schema.sh` (bash) 대체. 스캐폴더의 `hasNodeSchemaScript()` 가 이 파일 유무로 bash 생성 여부를 결정 | §5 |
> | `scripts/generate-erd.ts` | seeds 의 Mac 버전은 `spawnSync('claude', ['-p', prompt])` 라 Windows 에서 ENOENT · 길이 제한 | §8 |
> | `scripts/generate-index.ts` | 위와 동일 (스키마 생성 마지막 단계에서 호출) | §8 |
>
> 템플릿에 이 파일들이 없으면 스캐폴더가 `seeds/<db>/` 의 Mac 버전을 복사하므로 Windows 에서 깨진다.

**LLM CLI 별 참고 사항**:
- 세 CLI 모두 `scripts/find-cli.ts` 가 찾는다 (§1). `codex` 와 `agy` 는 `.env` 를 막는 인자로 부른다 (§13).

**절대 하지 말 것**:
- Mac 템플릿 파일 안에 `if (process.platform === 'win32')` 분기를 넣지 말 것. 폴더/템플릿 단위로 분리 (부록 참조).
- 위 7개와 아래 "검증 방법"에 적은 차이 외의 로직 차이가 Windows 템플릿에서 발견되면, 그것은 Mac 이관이 누락됐거나 새로운 Windows 특성 발견을 의미. 확인 후 이 문서에 새 섹션 추가.

### 검증 방법

새 Windows 템플릿을 만든 뒤:
```bash
diff templates/mac/<llm>-<db>/server.ts templates/windows/<llm>-<db>/server.ts
```
diff 결과가 위 표의 7개 지점과 아래의 알려진 차이에 국한되면 정상. 그 외 차이가 나오면 Mac 로직이 이관 안 됐거나 Windows 대응이 누락된 것.

알려진 차이 (OS 와 관계없지만 Windows 에만 있다):
- 엑셀로 넘기기 전에 `toExcelRows` 로 바꾼다. 객체는 그대로 두면 빈 칸이 되어 JSON 글자로, 날짜는 전부터 Windows 앱이 쓰던 UTC 글자(`2026-12-27T15:00:00.000Z`)로 바꾸고, 한 칸 한도(32,767자)를 넘는 글은 자르고 `…(잘림)` 을 붙인다 (#245)
- `/meta/table/:name` 이 `SalesLT.Customer` 처럼 점이나 `$` 가 든 이름을 받는다 (#245)
- MySQL claude · codex 의 `WITH` 허용, MySQL 의 연결 옵션, MongoDB 의 민감 필드 제외

---

## 1. `.cmd`/`.bat` 실행 파일과 `spawn`

### 특성
Windows 에서 npm 전역 설치 CLI 는 `.cmd` 셈(shim) 형태로 PATH 에 등록된다. Node 의 `child_process.spawn(cmd, args, { shell: false })` 는 `.cmd`/`.bat` 파일을 직접 실행할 수 없다 — 셸이 필요.

`shell: true` 로 하면 실행은 되지만 인자를 셸 문자열로 이어붙여 넘기므로 공백 포함 한글 인자가 여러 조각으로 쪼개지고 인젝션 위험도 생긴다.

설치 방법마다 파일 종류와 위치도 다르다. 아래는 2026-12-25 에 공식 문서와 공식 설치 스크립트, WinGet 매니페스트를 읽어 확인한 것이다. ★ 는 진짜 CLI 가 그 자리에 설치된 Windows 11 에서 실행까지 확인했고, 나머지는 가짜 파일로만 시험했다.

| CLI | 설치 스크립트 | WinGet | npm 전역 |
|---|---|---|---|
| `claude` | `%USERPROFILE%\.local\bin\claude.exe` | `Anthropic.ClaudeCode` ★ | `%APPDATA%\npm\claude.cmd` |
| `codex` | `%LOCALAPPDATA%\Programs\OpenAI\Codex\bin\codex.exe` | `OpenAI.Codex` | `%APPDATA%\npm\codex.cmd` ★ |
| `agy` | `%LOCALAPPDATA%\agy\bin\agy.exe` ★ | `Google.AntigravityCLI` | — |

WinGet 은 `%LOCALAPPDATA%\Microsoft\WinGet\Links` 에 이름을 만들고, 만들지 못하면 `...\WinGet\Packages\<패키지 ID>_Microsoft.Winget.Source_8wekyb3d8bbwe` 폴더를 PATH 에 넣는다. 이 확인을 한 PC 의 `claude` 가 뒤의 경우였다. `codex` 는 `Packages` 폴더 안의 이름이 `codex-x86_64-pc-windows-msvc.exe`(ARM 은 `codex-aarch64-pc-windows-msvc.exe`)라 PATH 의 `codex.exe` 로는 찾지 못한다. 그래서 `find-cli.ts` 가 그 이름도 본다.

### 영향
설치한 뒤 터미널을 다시 열지 않았거나 PATH 에 넣지 않는 옵션으로 설치하면, 설치돼 있는데도 앱이 CLI 를 찾지 못한다.

### 규칙 (Windows 템플릿 필수)
CLI 를 띄우는 곳은 모두 `scripts/find-cli.ts` 의 `findCli('<이름>')` 이 돌려준 `{ cmd, prefixArgs }` 로 `shell: false` spawn 한다. 찾는 순서는 다음과 같고, 실제로 있는 첫 파일을 쓴다.

1. `CLAUDE_CLI_PATH` · `CODEX_CLI_PATH` · `AGY_CLI_PATH` (환경변수, 없으면 `.env`)
2. PATH 의 폴더 차례대로, 폴더마다 `.exe` → `.cmd`
3. 위 표의 표준 설치 위치

`.cmd` 는 안에서 `%*` 앞에 적힌 파일을 꺼내 실행하고, 그것이 `.js` 면 지금의 node 로 실행한다. 래퍼 안의 폴더 표기는 npm 버전에 따라 `%~dp0` 와 `%dp0%` 두 가지다. PATH 와 표준 위치의 래퍼는 꺼낸 파일이 그 CLI 의 것일 때만 쓴다(이름만 같은 다른 프로그램의 래퍼를 거른다). `.env` 로 지정한 래퍼는 그대로 쓴다. 어디에도 없으면 이름을 그대로 실행해 `ENOENT` 를 받고, `chatErrorMessage()` (채팅) · `scriptErrorMessage()` (스키마 · ERD) 로 설치 방법을 알린다.

`.env` 의 경로는 따옴표 없이 적는다. dotenv 는 큰따옴표 안의 `\n` 과 `\r` 을 줄바꿈으로 바꿔 `"C:\...\npm\codex.cmd"` 같은 경로를 망가뜨린다.

프로젝트를 만들 때의 자동 실행도 만들어진 앱의 `find-cli.ts` 를 불러 CLI 를 확인한다(`src/windows-cli-check.ts`). 찾는 코드를 `src/` 에 따로 두지 않는다.

### 레퍼런스 구현
`templates/shared/windows/common/scripts/find-cli.ts`

### 검증 방법
`node --import tsx --test scripts/tests/find-cli.test.mjs`, 자동 실행은 `node --test scripts/tests/windows-auto-run-cli.test.mjs`

---

## 2. 명령어 라인 길이 제한 — 프롬프트를 인자로 넘기지 말 것

### 특성
Windows 프로세스 커맨드라인은 `CreateProcessW` 기준 최대 32767 자, 셸을 거치면 훨씬 짧아진다 (`cmd.exe` 약 8191 자). 시스템 프롬프트에 DB 스키마 (수만 자) 를 담아 `-p` 인자로 넘기면 `ENAMETOOLONG` 발생.

### 규칙
시스템 프롬프트는 임시 파일에 쓰고 `--system-prompt-file <path>` 로 넘긴다. 파일 경로는 `os.tmpdir() + crypto.randomUUID()` 로 충돌 방지, 자식 프로세스 종료 시 삭제.

질문도 인자로 넘기지 않고 표준 입력으로 준다. 사용자가 붙여 넣은 긴 글과 최근 대화(#245)가 붙으면 질문만으로도 한계를 넘는다. claude 는 `-p` 뒤에 글을 비우고, codex 는 `-` 를 준다. agy 는 `-p ''` 와 `--input-format stream-json` 을 주고 JSON 한 줄(`agyStdinMessage`)로 넣는다. 2026-12-27 에 agy 1.6.4 에서 43,407 토큰의 입력이 받아들여졌다.

레퍼런스 구현: `templates/windows/claude-mongodb/server.ts` 의 `cleanupSystemPromptFile` 처리.

---

## 3. 포트 점유 프로세스 종료 — `lsof`/`kill` 대신 `netstat`/`taskkill`

### 특성
Windows 에는 `lsof` 가 없다. LISTENING 상태의 PID 는 `netstat -ano -p tcp` 로 얻고 `taskkill /PID <pid> /F` 로 종료한다.

### 규칙
서버 재시작 시 포트 점유 해제 로직은 플랫폼별 분기 필요. 레퍼런스: `killPort()` 함수.

---

## 5. `generate-schema.ts` — bash 스크립트를 Node.js 로 대체

### 특성
Mac 템플릿은 DB 스키마 생성을 `scripts/generate-schema.sh` (bash) 로 처리한다. Windows 에서 `bash` 는 대개 WSL 런처(`System32\bash.exe`)로 잡히거나 설치되지 않으며, `python3` 도 Microsoft Store stub 이라 `.sh` 를 직접 실행할 수 없다.

스캐폴더(`src/index.ts`)의 `hasNodeSchemaScript()` 함수가 템플릿에 `scripts/generate-schema.ts` 가 있는지 확인하고, 있으면 다음 두 단계를 건너뛴다.

- `generateSchemaScript()` 의 `generate-schema.sh` 생성 (`skipBash` 옵션)
- `addSchemaToPackageScripts()` 의 `"schema": "bash scripts/generate-schema.sh"` 덮어쓰기

단, `extract-schema.ts` · `generate-index.ts` · `generate-schema-prompt.md` 등 `generate-schema.ts` 가 사용하는 공용 파일은 계속 seeds 에서 복사한다 (템플릿에 이미 있으면 보존 — §7).

이 파일이 없으면 스캐폴더가 bash 스크립트를 생성하고 package.json 을 덮어써 Windows 에서 `npm run schema` 가 `WSL ... execvpe(/bin/bash) failed` 로 실패한다.

> **이력**: 이 절이 처음 작성된 시점(c9682c7)에는 `hasNodeSchemaScript()` 가 문서에만 있고 `src/index.ts` 에는 구현되지 않았다. 그 결과 템플릿의 `"schema": "tsx scripts/generate-schema.ts"` 가 스캐폴딩 직후 bash 로 덮어써졌다. 이후 구현 완료 (`fix/windows-scaffold-template-overwrite`). **스펙에 스캐폴더 함수를 적을 때는 구현 여부를 함께 확인할 것.**

### 규칙
Windows 템플릿은 반드시 `scripts/generate-schema.ts` 를 포함해야 한다. 이 파일은 Mac 의 `generate-schema.sh` 와 동일한 흐름을 Node.js 로 구현한다:

1. 대화형 AI 모델 선택 + 업데이트 범위 선택
2. `scripts/extract-schema.ts` 로 DB 스키마 추출 (`runTsx()` — `shell: true` + npx 경유)
3. 배치 분할 후 `findCli()` 로 찾은 CLI 를 직접 실행 (`shell: false`, §1). 배치의 옛 상세 파일은 LLM 의 답을 읽은 뒤에 지운다. 먼저 지우면 호출이 실패했을 때 있던 문서를 잃는다. Claude 와 Codex 는 답에서 읽지 못한 상세 파일만 한 번 더 부탁하고, 그래도 빠진 것은 마지막에 이름을 알린다
4. MongoDB 는 전체 업데이트에서 상세 파일을 모두 만들었으면 `scripts/remove-dropped.ts` 로 DB 에서 지운 컬렉션의 상세 파일 삭제. 목록을 `collections/*.md` 로 만들기 때문이다
5. `scripts/generate-index.ts` 로 index.md · collection-mapping.md 생성

`npx` 는 Windows 에서도 `.cmd` 이므로 `runTsx()` 내부는 `shell: true` 를 사용해도 된다 — 인자를 외부에서 주입하지 않는 고정 문자열이기 때문에 인젝션 위험이 없다.

Claude 에게 넘기는 프롬프트는 `child.stdin.end(prompt)` 로 stdin 경유 전달 (커맨드라인 길이 제한 회피, §2 와 동일 이유). LLM 은 도구 없이 답만 하고 파일은 스크립트가 쓴다 (§13).

레퍼런스 구현: `templates/windows/claude-mongodb/scripts/generate-schema.ts`

---

## 4. 자식 프로세스 환경 변수 (spawn) — 민감 키 제거

Windows 특성은 아니지만 Windows 템플릿에도 동일 적용. `spawn` 시 부모 프로세스의 `DB_HOST`, `DB_USER_PASSWORD` 등 자격 증명 키를 삭제한 env 로 전달해 LLM 자식이 유출하지 못하게 막는다.

레퍼런스: `CLAUDE_CHILD_ENV`.

---

## 7. 스캐폴더는 Windows 템플릿 파일을 덮어쓰지 않는다

### 특성
스캐폴더(`src/index.ts`)는 템플릿 폴더를 복사한 뒤 여러 후처리 단계에서 파일을 **새로 생성하거나 seeds 에서 복사**한다. 이 후처리는 Mac 기준으로 작성돼 있다.

| 후처리 함수 | 생성/복사 파일 |
|---|---|
| `generateReadme()` | `README.md` (bash 코드블록 · `cp` 안내). Windows 템플릿은 `src/windows-readme.ts` 의 `buildWindowsReadme()` 가 만든다 |
| `generateInstallScripts()` | `install.sh` · `install.bat` |
| `generateStartScripts()` | `start.sh` · `start.bat` |
| `generateSchemaScript()` | seeds → `extract-schema.ts` · `generate-index.ts` · `generate-schema-prompt.md`, `generate-schema.sh` 생성 |
| `generateErdScript()` | seeds → `generate-erd.ts` |

### 영향
Windows 템플릿은 Windows 실기 검증을 거친 완성본인데, 후처리가 그 위에 Mac 기준 결과물을 덮어쓰면 검증된 Windows 대응이 사라진다. 실제 발생 사례:
- `package.json` 의 `schema` 가 bash 로 덮어써짐 → WSL bash 오류 (§5)
- `generate-erd.ts` · `generate-index.ts` 가 seeds 의 Mac 버전으로 복사됨 → `spawnSync claude ENOENT` (§8)
- 검증된 `install.bat` · `start.bat` (괄호 블록 대신 `goto` 사용) 이 생성본으로 교체되고, Windows 에 불필요한 `.sh` 가 추가됨

**템플릿 폴더를 직접 실행해 검증하면 이 문제가 드러나지 않는다.** 반드시 스캐폴더를 거친 결과물로 검증해야 한다 (아래 검증 방법).

### 규칙
- Windows 템플릿(`templates/windows/<combo>/`) 을 사용한 경우 (`isWindowsTemplate`), **템플릿에 이미 있는 파일은 후처리가 덮어쓰지 않는다.**
  - `install.bat` · `start.bat` 이 템플릿에 있으면 해당 생성 함수를 건너뛴다 (`templateHas()`).
  - seeds 파일 복사는 `copySeedFile(src, dest, keepExisting)` 를 사용 — `keepExisting` 이면 기존 파일 보존.
- mac fallback (Windows 템플릿이 아직 없는 combo) 과 Mac 은 기존 동작 그대로 유지한다.
- 플랫폼 판단은 스캐폴더가 **어느 템플릿 폴더를 골랐는지**로 한다 (템플릿 파일 내부 분기 금지 원칙과 동일).

### 레퍼런스 구현
`src/index.ts` 의 `isWindowsTemplate` · `templateHas()` · `copySeedFile()`

### 검증 방법
Windows 플랫폼을 모의한 스캐폴딩 결과물을 템플릿과 diff:
```bash
# win.mjs: Object.defineProperty(process, 'platform', { value: 'win32' });
node --import ./win.mjs dist/index.js <combo>     # 대화형 선택 진행
node scripts/compose-template.mjs windows/<combo> <combo>-template   # 공유 파일까지 합친 템플릿
diff -rq <combo>-template <combo> | grep -v node_modules
```
허용되는 차이는 `_gitignore → .gitignore`, `package.json` 의 `name`, 스캐폴더가 만드는 `README.md`, seeds 에서 추가된 공용 파일(템플릿에 없던 것)뿐. 그 외 `differ` 가 나오면 후처리가 템플릿을 덮어쓴 것.

Mac 회귀 확인: 수정 전/후 스캐폴더로 각각 생성한 결과물을 `diff -r -x node_modules -x package-lock.json` 해서 동일해야 한다.

---

## 8. seeds 의 LLM 호출 스크립트 — Windows 템플릿 자체 버전 필수

### 특성
`seeds/<db>/generate-erd.ts` · `seeds/<db>/generate-index.ts` 는 Claude CLI 를 다음처럼 호출한다(Mac 이 쓴다).
```ts
spawnSync('claude', ['-p', prompt, '--model', MODEL, '--allowedTools', 'Bash'], { stdio: ['ignore', ...] })
```

### 영향
- `'claude'` 문자열 그대로 `shell: false` 실행 → npm 설치 CLI 는 `claude.cmd` shim 이라 `spawnSync claude ENOENT` (§1)
- 프롬프트(인덱스 + 매핑 + 컬렉션 상세, 수십 KB) 를 `-p` 인자로 전달 → 커맨드라인 길이 제한 (§2)
- `erd.bat` 실행 시 즉시 실패, `schema.bat` 은 마지막 enrichment 단계(`generate-index.ts`) 에서 실패

### 규칙
Windows 템플릿은 `scripts/generate-erd.ts` · `scripts/generate-index.ts` 를 자체 포함한다. seeds 원본 대비 델타:
1. `findCli()` 로 찾은 파일을 `shell: false` 로 실행 (§1)
2. 프롬프트는 인자에서 빼고 stdin 으로 전달 (§2)
3. LLM 의 도구를 끄고, 답을 받아 스크립트가 파일을 쓴다 (§13)

참고: `@anthropic-ai/claude-code` 2.x 의 npm `bin` 은 `bin/claude.exe` 이므로 npm 이 생성하는 `claude.cmd` shim 에 `%dp0%\node_modules\...\claude.exe` 경로가 들어 있어 §1 의 방법으로 해결된다.

seeds 에 새 스크립트가 추가될 때 Claude CLI(또는 다른 LLM CLI) 를 spawn 한다면 동일하게 Windows 템플릿 버전을 만들어야 한다. 확인 방법:
```bash
grep -n "spawn" seeds/<db>/*.ts
```

### 레퍼런스 구현
`templates/windows/claude-mongodb/scripts/generate-erd.ts`, `generate-index.ts`, `templates/shared/windows/claude/scripts/run-claude.ts`

### 검증 방법
`node --test scripts/tests/windows-env-block.test.mjs`: 가짜 CLI 로 받은 인자와 stdin 의 프롬프트, 쓰는 파일을 본다.

---

## 9. 스캐폴더 자체의 명령 실행 규칙 (자동 설정 단계)

§1~§8 은 생성되는 템플릿 쪽 규칙이다. 스캐폴더(`src/index.ts`) 자신도 사용자 PC(Windows 포함) 에서 실행되므로 아래를 지킨다.

### 특성
- `execSync`/`spawnSync` 에 `shell: true` 또는 문자열 명령을 주면 Windows 에서는 **cmd.exe** 가 실행된다. PowerShell 이 아니다. cmd.exe 에는 `cp` · `rm` · `chmod` 등이 없다.
- `npm` · `pnpm` · `yarn` · `npx` 는 Windows 에서 `.cmd` 이므로 `shell: false` 로 실행하면 ENOENT/EINVAL.
- `shell: true` 에 인자 배열을 같이 넘기면 Node 24 에서 `DEP0190` 경고가 출력된다.

### 영향
자동 설정의 `.env 파일 생성` 단계가 `execSync('cp .env.example .env')` 로 구현돼 있어 Windows 에서 `Command failed: cp .env.example .env` 로 중단됐다.

### 규칙
- 파일 복사·삭제·권한 변경은 셸 명령 대신 Node API (`fs.copyFileSync` · `fs.rmSync` · `fs.chmodSync`) 를 쓴다. OS 분기 불필요.
- 패키지 매니저 · docker 실행은 `run(cmd, args, opts)` 헬퍼를 쓴다. Mac/Linux 는 `spawnSync(cmd, args)`, Windows 는 고정 인자만 이어붙인 문자열을 `shell: true` 로 실행 (DEP0190 회피). **개행·사용자 입력이 들어가는 인자(긴 프롬프트 등) 에는 쓰지 말 것** — 그런 경우는 stdin 으로 전달.
- 사용자에게 보여주는 안내 명령은 플랫폼에 맞춘다 (`ENV_COPY_CMD`: Windows `copy .env.example .env` — cmd.exe · PowerShell 양쪽 동작).
- 스캐폴더 안의 플랫폼 분기는 허용된다 (템플릿 선택과 같은 레벨). 금지 대상은 **템플릿 파일 내부** 분기다.

### 레퍼런스 구현
`src/index.ts` 의 `IS_WINDOWS` · `ENV_COPY_CMD` · `run()`, `runAutoSetup()` 의 `.env 파일 생성` 단계 (`copyFileSync`)

---

## 10. 샘플 데이터(seed) — bash 스크립트를 Node.js 로 대체

### 특성
Mac 앱의 `npm run seed` 는 `bash scripts/seed.sh` 다. bash 말고도 curl, unzip, openssl, sed, awk 와 Oracle 은 git 이 필요하다. Windows 에서는 §5 와 같은 이유(WSL bash)로 실패한다.

### 규칙
- Windows 템플릿이면 스캐폴더가 `seeds/<db>/seed.ts` 와 `seeds/shared/docker-seed.ts` 를 `scripts/` 에 복사하고 `"seed": "tsx scripts/seed.ts"` 를 넣는다. `seed.sh` 는 넣지 않는다.
- 스크립트는 Node 와 Docker CLI 만 쓴다. `docker` 는 `docker.exe` 라 `shell: false` 로 바로 실행된다. 컨테이너 안의 명령도 `bash -c` 를 거치지 않고 인자 배열로 준다. 따옴표를 cmd 에 맞춰 바꿀 일이 없다.
- SQL 은 표준 입력으로 넘긴다. 만든 비밀번호를 명령줄과 화면에 내지 않는다.
- `.env` 는 있는 항목의 값만 바꾸고 CRLF 를 그대로 둔다. 데이터를 넣다 실패하면 바꾸지 않는다.
- OS 분기가 없다. Mac 앱은 #403 에서 바꾼다.

### 레퍼런스 구현
`seeds/shared/docker-seed.ts`, `src/index.ts` 의 `generateNodeSeedScript()`

### 검증 방법
- `node --import tsx --test scripts/tests/windows-seed.test.mjs`: 가짜 docker 와 가짜 내려받기로 돌린다. PATH 에는 가짜 docker 만 있다
- 진짜로는 Docker 와 샘플 데이터를 골라 만든 앱에서 `docker compose -f docker/docker-compose.yml up -d`, `copy .env.example .env`, `npm.cmd run seed` 를 차례로 실행한다

---

## 11. 표준 입력이 파이프이면 CLI 의 질문 화면이 뜨지 않는다

### 특성
Windows 에서 표준 입력으로 파이프를 주고 CLI(`dist/index.js`)를 돌리면 첫 질문에서 `TTY initialization failed: uv_tty_init returned EBADF` 로 끝난다(종료 코드 1). 2026-12-24 에 Windows 11, Node v26.15.0, Git Bash 에서 확인했다. 배너(`create-database-chat`)까지는 나온다. Mac 과 Linux 에서는 0 으로 끝난다(Mac 은 `work_history/0288-check-script.md`, Linux 는 CI).

### 영향
`scripts/check.sh` 는 빈 파이프로 시작 화면을 확인하므로 Windows 에서는 이름까지만 볼 수 있다. 터미널에서 직접 실행하는 사용자에게는 영향이 없다.

같은 스크립트를 Git Bash 에서 돌릴 때 다른 것이 둘 더 있다.
- `chmod -x` 를 해도 셔뱅이 있는 파일은 `[ -x ]` 가 참이라, 실행 권한 누락을 잡지 못한다.
- `perl` 의 `alarm` 뒤에 셔뱅(`#!/usr/bin/env node`)이 있는 파일을 `exec` 하면 제한 시간이 지나도 끊기지 않는다. `node <파일>` 로 바로 띄우면 끊긴다. Git Bash 의 `timeout` 은 어느 쪽이든 끊는다.

### 규칙
`scripts/check.sh` 는 Windows 에서만, 이름이 나왔고 이 오류 하나로 끝났을 때(종료 코드 1) 통과로 본다. 첫 질문과 실행 권한은 확인하지 못했다고 출력한다. 시간 제한은 Windows 면 `timeout`, 아니면 `perl` 로 건다. 첫 질문 뒤까지 자동으로 돌려 볼 때는 파이프 대신 가상 터미널(ConPTY)을 쓴다.

### 레퍼런스 구현
`scripts/check.sh` 의 `on_windows`, `with_time_limit`, `ended_by_windows_pipe`. 테스트는 `scripts/tests/check.test.sh`.

### 검증 방법
Git Bash 에서 `npm run build` 뒤 빈 폴더로 가서 `: | node <저장소>/dist/index.js` 를 돌리면 위 오류가 나온다. `node-pty` 로 띄우면 프로젝트 생성까지 된다.

---

## 12. 스크립트의 줄 끝과 실행 권한

### 특성
- cmd 는 LF 인 `.bat` 을 잘못 읽는다. 한글(UTF-8)이 있으면 줄이 중간에서 잘려 나머지가 명령으로 실행된다. 반대로 Mac 과 Linux 의 bash 는 CRLF 인 `.sh` 를 읽지 못한다(`env: bash\r`).
- 저장소에는 모든 파일이 LF 로 들어 있고, 받는 PC 의 git 설정(`core.autocrlf`)에 따라 다르게 풀린다. `npm publish` 는 그 폴더의 줄 끝 그대로 묶는다.
- Windows 에는 실행 권한 비트가 없다. Node 의 `writeFile(..., { mode: 0o755 })` 와 `chmod(0o755)` 는 오류 없이 끝나지만 실행 권한을 주지 않는다. `.bat` 은 확장자로 실행되므로 따로 할 일이 없다.
- CRLF 여도 `chcp 65001` 뒤에 한글(UTF-8)이 든 줄이 바로 이어지면 cmd 가 줄 위치를 잃고 다음 줄의 중간부터 명령으로 실행할 때가 있다. 주석, `echo`, 괄호 블록 안에서 모두 난다. 줄의 내용에 따라 나거나 나지 않고, 파일 안의 위치와는 상관없다. 왜 그런지는 확인하지 못했다.

### 영향
2026-12-24 에 Windows 11, 콘솔 코드 페이지 949 에서 `templates/windows` 의 `.bat` 60개를 세 상황으로 돌렸다. LF 면 180건이 모두 실패했다. CRLF 면 `start.bat`, `schema.bat`, `erd.bat` 135건이 모두 할 일을 했다. `install.bat` 의 실패(45건 중 42건)는 줄 끝이 아니라 괄호 블록 안에서 이스케이프하지 않은 `<...>` 와 `(agy)` 때문이었다. `erd.bat` 15개도 설치 전에 돌리면 주석의 일부가 명령으로 실행돼 오류 문구가 섞였다. 둘 다 #331 에서 고쳤다.

같은 날 무작위 문장으로 재면, 한글이 든 줄 넷이 바로 이어질 때 238번 중 143번, 괄호 블록 안에서는 264번 중 157번 오류가 났다. 사이에 영문 줄, `echo.`, `rem` 을 한 줄 두면 1,004번 중 한 번도 나지 않았다(#331).

### 규칙
- `.sh` 는 LF, `.bat` 과 `.ps1` 은 CRLF 다. 저장소에서는 `.gitattributes` 가 맞춘다.
- 만든 프로젝트에서는 스캐폴더가 맞춘다. 템플릿의 `.bat` 은 `writeTemplateBatFiles()` 가 CRLF 로 쓰고, 스캐폴더가 새로 쓰는 `.bat` 은 `toCrlf()`, seeds 에서 읽어 쓰는 `.sh` 는 `toLf()` 를 거친다. 템플릿에 `.ps1` 이 생기면 `.bat` 과 같이 다룬다.
- `.bat` 에는 한글이 든 줄을 바로 이어 쓰지 않는다. 여러 줄짜리 주석은 영어로 쓰고, 화면에 보일 한글 줄이 이어지면 사이에 `rem` 을 한 줄 둔다.
- `echo` 문구의 `<`, `>`, `&`, `|` 앞에는 `^` 를 붙인다. 괄호 블록 안이면 `(`, `)` 앞에도 붙인다.
- 프로젝트 폴더를 훑어 바꾸지 않는다. 이미 있는 폴더에 만들 수 있어 사용자의 파일까지 바뀐다.
- `mode: 0o755` 는 Mac 과 Linux 를 위한 것이다. Windows 분기를 넣지 않는다.
- `.gitattributes` 가 생기기 전에 받은 폴더의 파일은 저절로 바뀌지 않는다. 새로 복제하거나, 커밋하지 않은 변경이 없을 때 해당 파일을 지우고 `git checkout -- <파일>` 로 다시 푼다.

### 레퍼런스 구현
`.gitattributes`, `src/line-endings.ts`

### 검증 방법
- `node --import tsx --test scripts/tests/line-endings.test.mjs`
- `node --test scripts/tests/windows-bat.test.mjs`: `templates/windows` 의 `.bat` 을 가짜 node, npm, LLM CLI 로 돌린다(Windows 에서만 돈다. 다른 OS 에서는 글자만 본다)
- 새로 복제한 폴더에서 `git ls-files --eol '*.sh' '*.bat'`: `.sh` 는 `w/lf`, `.bat` 은 `w/crlf`
- `.bat` 을 자동으로 돌려 볼 때는 콘솔이 있어야 한다. Node 의 `spawn` 에 `detached: true` 를 주면 콘솔 없이 떠서 `chcp 65001` 이 듣지 않고, CRLF 인 파일도 깨져 보인다.
- 에이전트(Claude Code)의 셸에서는 `.bat` 을 `.\start.bat` 이나 전체 경로로 부른다(Git Bash 에서는 `'.\start.bat'` 처럼 따옴표로 감싼다. 감싸지 않으면 `\` 가 사라진다). 그 셸에는 환경변수 `NoDefaultCurrentDirectoryInExePath` 가 있어, `cmd` 가 이름만 적은 `start.bat` 과 `call start.bat` 을 현재 폴더에 파일이 있어도 찾지 못한다(거기서 띄운 `.bat` 안의 `call` 도 같다). 앱의 문제가 아니며, 이 변수가 없는 사용자의 터미널에서는 이름만 적어도 된다.
- 터미널 창을 시연하며 맨 앞에 보이는지 확인할 때는 `conhost.exe cmd /c npm run schema` 처럼 띄우고(`npm` 은 `.cmd` 라 `cmd /c` 없이 바로 주면 시작되지 않는다), 그 conhost 의 자식 프로세스(`ParentProcessId` 가 conhost 의 PID 인 것)의 `MainWindowHandle` 을 쓴다. 창의 주인은 자식이라 conhost 의 `MainWindowHandle` 은 0 이고, `npm` 이 창 제목을 바꾸므로 제목으로도 찾지 못한다. `ShowWindow(핸들, 3)` 으로 화면 가득 키우고 `SetForegroundWindow` 로 올린 뒤, `GetForegroundWindow` 가 그 핸들인지 본다. 올라오지 않으면 `CLAUDE.md` "소통"에서 브라우저가 가려졌을 때처럼 한다: 다른 창 위에 고정하지 않고 어디를 누르면 보이는지 알린다. 결과가 화면 안에 있는지 사진으로 확인할 때는 화면 크기를 읽기 전에 `SetProcessDPIAware()`(user32.dll)를 부른다. 부르지 않으면 배율이 켜진 화면에서는 왼쪽 위만 찍힌다(1920×1200, 배율 150% 에서 1280×800). 크기를 읽은 뒤에 부르면 .NET 의 `Screen` 은 처음 읽은 값을 그대로 써서 똑같이 잘린다. 이미 크기를 읽은 프로그램이면 새로 시작해 먼저 부른다.

---

## 13. CLI 의 기본 제한은 .env 읽기를 막지 않는다

### 특성
2026-12-26 에 Windows 11(빌드 26300), codex-cli 0.180.0, agy 1.6.4 에서 확인했다(#359).
- codex 의 `--sandbox read-only` 와 `workspace-write` 는 쓰기만 제한한다. 셸(PowerShell)로 절대 경로의 `.env` 가 읽힌다. `workspace-write` 는 작업 폴더의 `.env` 도 고친다.
- claude 의 `--allowedTools` 는 도구를 끄지 않는다. 거부 규칙(`.claude/settings.local.json`)은 `cat .env` 처럼 적어 둔 모양만 막아 `node` 와 `grep -r` 로 읽힌다. 2026-12-27 에 Claude Code 2.1.356 에서 확인했다(#221, #367).
- agy 의 `--sandbox` 는 셸만 제한한다. 파일 보기 도구로 `.env` 가 읽힌다. 셸도 다 막지 못해 `Select-String` 으로 값이 나온 적이 있다.
- codex 의 권한 프로필로 읽을 수 있는 폴더를 좁히는 것은 샌드박스 방식(`windows.sandbox`)이 `mxc` 일 때만 된다. `elevated` 와 `unelevated` 는 그런 프로필이면 실행을 거부한다. `mxc` 는 최근 Windows 11 에만 있다. `--ignore-user-config` 를 주면 사용자가 고른 방식도 빠진다.

### 영향
빈 폴더에서 실행해도(#219) LLM 이 `.env` 의 절대 경로를 알면 DB 비밀번호가 LLM 에 보내졌다. 스키마와 ERD 스크립트에서는 `.env` 를 고칠 수도 있었다. 모델이 스스로 거절할 때가 있지만 막는 장치가 아니다.

### 규칙
- 서버와 스크립트 모두 `CLAUDE_GUARD_ARGS`, `CODEX_GUARD_ARGS`, `AGY_GUARD_ARGS` 로 부른다. `--sandbox` 만 주거나 `--allowedTools Bash`, `--dangerously-skip-permissions` 를 넣지 않는다.
- claude 는 프로젝트 폴더에서 실행한다. 프롬프트에 든 `@.env` 는 도구가 아니라 Claude Code 가 붙이는 것이라 그 폴더의 거부 규칙이 막는다.
- claude 의 긴 답은 `assistant` 이벤트를 모두 이어 읽는다. 출력 한도를 넘으면 `result` 이벤트에는 마지막 조각만 남는다.
- LLM 이 파일을 쓰게 하지 않는다. 답을 텍스트로 받아 스크립트가 쓴다.
- 옵션을 모르는 옛 CLI 는 실행을 거부한다. 옵션을 빼고 다시 실행하지 않고 `claude update`, `codex update`, `agy update` 를 안내한다. 옛 codex 는 표준 입력을 다 읽기 전에 끝나므로 `stdin` 의 `error` 를 받아 둔다. 받지 않으면 서버가 죽는다.
- 사용자의 `~/.codex/config.toml` 은 읽지 않는다. 거기에 둔 프록시와 모델 제공자 설정도 쓰이지 않는다.

### 레퍼런스 구현
`templates/shared/windows/claude/scripts/run-claude.ts`, `templates/shared/windows/codex/scripts/run-codex.ts`, `templates/shared/windows/gemini/scripts/run-agy.ts`

### 검증 방법
- `node --test scripts/tests/windows-env-block.test.mjs`: 가짜 CLI 로 채팅과 스크립트가 넘기는 인자, 옛 CLI 의 안내, 쓰는 파일을 본다(Windows 에서만 돈다).
- 진짜 CLI 로 막히는지는 가짜 값만 든 `.env` 를 저장소 밖에 두고, 그 절대 경로를 보여 달라고 부탁해서 본다. `codex exec --json` 과 `agy --output-format stream-json` 의 이벤트에서 도구 호출이 없거나 거부됐는지 센다. `claude --output-format stream-json --verbose` 는 `init` 이벤트의 `tools` 가 비었는지 본다. 막지 않은 인자로도 돌려 견준다. CLI 를 올리거나 인자를 바꾸면 다시 본다.

---

## 14. chmod 600 은 Windows 의 파일 권한(ACL)을 바꾸지 않는다

### 특성
2026-12-27 에 Windows 11(빌드 26300), Node.js 26.15.0 에서 가짜 `.env` 로 확인했다(#221).
- Node 의 `chmodSync(파일, 0o600)` 은 오류 없이 끝나지만 `icacls` 의 출력이 그대로이고, `statSync` 의 mode 는 666 이다. `0o400` 을 주면 444 가 된다. 쓰기 가능 여부만 바뀌고, 누가 읽는지는 바뀌지 않는다.
- 새 파일의 권한은 폴더에서 물려받는다. 사용자 폴더(`C:\Users\<사용자>`) 아래에서는 SYSTEM, Administrators, 본인만 접근한다. `C:\Project` 아래에서는 `BUILTIN\Users` 가 읽고 `Authenticated Users` 가 고칠 수 있다.
- `icacls .env /inheritance:r /grant:r "${env:USERNAME}:F"` 를 주면 본인만 남고, 본인은 그대로 읽고 쓴다.

### 영향
사용자 폴더 밖에 만든 프로젝트의 `.env` 는 같은 PC 의 다른 계정이 읽고 고칠 수 있다. LLM 차단과는 관계가 없다. LLM CLI 는 사용자와 같은 계정으로 돌아 `chmod 600` 도 ACL 도 막지 못한다. LLM 을 막는 것은 §4 와 §13 이다.

### 규칙
- Windows 의 `.env` 를 `chmod` 로 보호했다고 문서나 화면에 적지 않는다.
- 스캐폴더는 Windows 에서 권한을 바꾸지 않는다. 사용자에게는 프로젝트를 사용자 폴더 안에 만들거나 위 `icacls` 명령을 쓰라고 안내한다.
- 스캐폴더가 ACL 을 직접 좁히게 할지는 정하지 않았다.

### 레퍼런스 구현
`WINDOWS_SETUP.ko.md` 6절의 "다른 계정이 `.env` 를 읽지 못하게 하기". `src/index.ts` 의 `chmodSync(envPath, 0o600)` 은 Windows 가 아닐 때만 돈다.

### 검증 방법
사용자 폴더 밖에 가짜 `.env` 를 만들고 `icacls` 로 앞뒤를 견준다. 진짜 `.env` 와 폴더의 권한은 바꾸지 않는다.

---

## 15. 파일 이름의 `:` 는 오류 없이 숨은 스트림에 써진다

### 특성
`fs.writeFileSync('tables/a:b.md', ...)` 는 오류를 내지 않는다. NTFS 는 `a` 라는 0바이트 파일을 만들고 내용을 그 파일의 대체 스트림 `b.md` 에 쓴다. `existsSync('tables/a:b.md')` 도 true 다. `/` 와 `?` 는 오류가 난다. 2026-12-27 에 Windows 11 에서 확인했다(#367).

### 영향
이름에 `:` 가 있는 테이블(MongoDB 컬렉션 이름에 쓸 수 있다)의 문서가 폴더 목록에 없는데 "완료"로 나온다.

### 규칙 (Windows 템플릿 필수)
테이블이나 컬렉션 이름으로 파일을 쓸 때 `:` 가 있으면 쓰지 않고 알린다. claude 와 codex 템플릿이 지킨다. gemini 의 `generate-schema.ts` 는 아직 막지 않는다.

### 레퍼런스 구현
`templates/shared/windows/claude/scripts/run-claude.ts` 의 `writeAnswer`

### 검증 방법
`node --test scripts/tests/windows-env-block.test.mjs` 의 "답에서 빠지거나 쓸 수 없는 파일만 알리고" (claude-mysql, 이름 `x:y`)

---

## 16. 다른 프로그램이 열어 둔 파일은 지워지지 않는다

### 특성
Excel 처럼 파일을 열어 둔 프로그램이 있으면 `rmSync` 가 `EPERM` 이나 `EBUSY` 로 실패한다. `force: true` 를 줘도 같다. Mac 은 열린 파일도 지운다. 2026-12-27 에 Windows 11(빌드 26300), Node.js 26.15.0 에서 확인했다(#245).

### 영향
`data\exports` 의 엑셀 파일을 연 채 Session 을 지우면 기록은 지워졌는데 화면에는 "삭제 실패"가 나왔다. 그대로 서버를 다시 켜면 시작 때의 정리(`cleanupOrphans`)가 같은 오류를 내 서버가 꺼졌다.

### 규칙 (Windows 템플릿 필수)
- Session 과 엑셀 기록을 지우는 경로는 이 두 오류를 성공으로 답한다. 기록은 이미 지워졌고, 남은 파일과 폴더(Session 제목이 든 `_session.json` 포함)는 다음 시작 때 지운다.
- 시작 때의 정리는 이 두 오류를 로그로 남기고 넘어간다.
- 두 OS 가 함께 쓰는 `history-db.ts` 에는 넣지 않고 Windows 의 `export-files.ts` 에 둔다.

### 레퍼런스 구현
`templates/shared/windows/common/scripts/export-files.ts` 의 `isFileInUse`, `cleanupExports`

### 검증 방법
`node --test scripts/tests/windows-history.test.mjs` 의 "엑셀 파일이 열려 있어도 지우고 다시 시작한다"

---

## 부록: 추가 규칙 검토 시 체크리스트

새 Windows 특성을 발견하면 아래 형식으로 이 문서에 추가:
1. **특성**: OS 가 어떻게 다르게 동작하는가 (Mac/Linux 대비)
2. **영향**: 어떤 기능이 어떻게 깨지는가
3. **규칙**: 코드에서 지켜야 하는 처리 (플랫폼 가드 조건 포함)
4. **레퍼런스 구현**: 이미 검증된 코드 위치
5. **검증 방법**: 재현/검증 절차

**플랫폼 가드는 파일 안이 아니라 폴더/템플릿 단위에서 한다.** Windows 전용 폴더는 그 안의 모든 코드가 Windows 를 가정. `process.platform` 조건분기를 파일 내부에 넣으면 나중에 뭐가 뭔지 구분이 안 되므로 금지.
