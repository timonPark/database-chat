# Gemini 모델

`--model` 인자 또는 `GEMINI_MODEL` 환경 변수로 지정하는 모델 ID입니다. 실제 목록은 `agy models`로 확인하세요.

## 지원 모델 (2026-12-28, `agy` 1.6.4 의 `agy models`)

| 모델 ID | 이름 | |
| --- | --- | --- |
| `gemini-4-hydrogen-low` | Gemini Hydrogen (Low) | **기본값** |
| `gemini-4-hydrogen-medium` | Gemini Hydrogen (Medium) | |
| `gemini-4-hydrogen-high` | Gemini Hydrogen (High) | |
| `gemini-4-hydrogen-xhigh` | Gemini Hydrogen (XHigh) | |
| `gemini-helium-low` | Gemini Helium (Low) | |
| `gemini-helium-medium` | Gemini Helium (Medium) | |
| `gemini-helium-high` | Gemini Helium (High) | |
| `gemini-helium-xhigh` | Gemini Helium (XHigh) | |
| `gemini-4-neon-low` | Gemini Neon (Low) | |
| `gemini-4-neon-medium` | Gemini Neon (Medium) | |
| `gemini-4-neon-high` | Gemini Neon (High) | |
| `gemini-4-neon-xhigh` | Gemini Neon (XHigh) | |
| `gemini-4-carbon-low` | Gemini Carbon (Low) | |
| `gemini-4-carbon-medium` | Gemini Carbon (Medium) | |
| `gemini-4-carbon-high` | Gemini Carbon (High) | |
| `gemini-pro-orchestrator` | Orchestrator (Carbon) | |
| `gemini-pro-orchestrator-neon` | Orchestrator (Neon) | |

`gemini-3.` 으로 시작하는 옛 모델은 이 목록에 없고, 부르면 `invalid model selection` 오류로 끝난다. 한 계정에서 본 목록이라 계정에 따라 다를 수 있다. Mac 템플릿의 기본값은 아직 옛 `gemini-3.8-flash-medium` 이다.

> `agy`는 Antigravity 카탈로그에 따라 Claude/GPT-OSS 등 다른 벤더 모델도 노출할 수 있으나, 이 provider 문서는 **Gemini 계열만** 사용합니다.

접미어 `-low` / `-medium` / `-high` / `-xhigh`는 추론 강도(reasoning effort) 프리셋입니다. `--effort` 플래그로 별도 지정할 수도 있습니다.

## 선택 기준

| 용도 | 추천 |
| --- | --- |
| **기본 (빠름·저비용)** | `gemini-4-hydrogen-low` |
| **정확도 우선** | `gemini-4-neon-medium` (견줘 보지 않음) |

- [Google 가격표](https://aistudio.google.com/docs/pricing)(2026-12-28)에서 Hydrogen 과 Helium 은 100만 토큰당 입력 $1.50 · 출력 $7.50 으로 같고, Neon($3.00 · $15.00)과 Carbon($4.00 · $20.00)은 더 비쌉니다. 더 싼 Flash-Lite 는 `agy models` 에 없습니다.
- 자연어 케이스(Oracle 13개, MongoDB 8개)를 `gemini-4-hydrogen-low` 는 Oracle 5번 · MongoDB 4번, `gemini-helium-low` 는 5번씩 돌려 모두 통과했고 걸린 시간도 비슷했습니다. 차이가 없어 비교의 기준이던 Hydrogen 을 기본으로 두었습니다(#377).
- 더 무거운 모델은 케이스별 오버라이드. `.env`의 `GEMINI_MODEL`만 바꿔 선택적으로 사용하세요.

서버 코드 폴백:

```ts
const GEMINI_MODEL: string = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen-low';
```

## 오버라이드 방법

`.env`:

```
GEMINI_MODEL=gemini-4-neon-medium
```

또는 셸에서 임시로:

```
GEMINI_MODEL=gemini-4-neon-medium npm start
```

## 모델 ID 갱신 정책

- `agy`가 새 모델을 노출하면(`agy models` 결과에 새 ID 등장) 각 `gemini-<db>/`의 `server.ts` · `scripts/generate-*.ts` 폴백 값과 `.env.example` 을 함께 갱신하세요. Windows 템플릿의 값이 서로 같은지는 `scripts/tests/windows-gemini-model.test.mjs` 가 봅니다. 이 문서의 목록도 잊지 말고 갱신합니다.
- 사용자가 `.env`에 명시적으로 값을 넣은 경우가 많으므로, 기본값만 바꾸는 것은 파괴적이지 않습니다.

## 참고

- 모델 카드: <https://ai.google.dev/gemini-api/docs/models>
- Antigravity: <https://antigravity.google>
- 자매 문서: [`../claude/models.md`](../claude/models.md), [`../codex/models.md`](../codex/models.md)
