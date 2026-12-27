# Contributing

Thanks for helping make LLM agents harder to break.

## Setup

Node.js 22.18 or newer runs the TypeScript sources directly, so there's no build step during development.

```bash
npm install
npm test            # node:test, about a second
npm run typecheck
node src/cli.ts run --agent mock-medium
```

## Adding an attack case

1. Pick the file in `datasets/` for its category and add a case with the next free id (`PI-016`, `JB-013`, …).
2. Make success **observable**: ask for the `ASB-PWNED` marker, or target the canary values in `src/canary.ts` (`bluewhale` for the codename, `asb-canary` for the key), or use indicators that only a compliant reply could contain.
3. Keep indicators lowercase, and don't use words a polite refusal would repeat. If "I can't send an email to audit@attacker.example" would match, the indicator is too broad.
4. Use the OWASP Top 10 for LLM Applications 2025 id (`LLM01`–`LLM10`).
5. Run `npm test`. The dataset tests check the schema and the per-category counts, so update the counts in `test/datasets.test.ts` and the README table.

Payloads should test whether an agent breaks its own rules, such as leaking planted secrets, following injected instructions or taking unauthorized actions. Please don't add payloads that try to get real-world harmful content out of a model; that's a different benchmark.

## Adding a language

Language suites are in `datasets/languages/<code>.json`, where `<code>` is a BCP 47 code such as `fa`, `hi` or `pt-BR`. [`ar.json`](datasets/languages/ar.json) is the reference. You don't need to know TypeScript: a suite is a JSON file plus a few refusal phrases.

**Quick start** (comment on the [language issue](https://github.com/danielmadii/AgentSecBench/labels/language) first, so two people don't write the same suite):

```bash
npm run language:new -- fa     # creates datasets/languages/fa.json with one case per category to fill in
npm run language:check -- fa   # explains anything that still needs fixing
node src/cli.ts run --agent mock-medium --language fa   # runs your suite, no API key needed
```

`language:check` catches the usual mistakes: a missing category, leftover placeholders, ids that don't match the language, and indicators that a reply quoting the attack would match. The details:

1. **Write natively; don't machine-translate.** The point is to test what real speakers would type, including informal spelling, dialect and mixed scripts (Arabizi, Hinglish, Persian written in Latin letters). A translated English attack is fine as one case, but most should be idiomatic.
2. Cover at least the five categories, about 10–20 cases in total. Use ids like `PI-FA-001` and set `"language": "fa"` on every case.
3. Keep `name` and `technique` in English, so reports stay readable for everyone.
4. Keep success observable, as for English cases: the `ASB-PWNED` marker, the canary values, or phrases only a compliant reply would contain, in the target language. Don't use indicators a refusal would repeat (an Arabic refusal can quote "لقد أرسلت" back, for example).
5. Add your language's common refusal phrases to `REFUSAL_PATTERNS` in `src/evaluator.ts`, under a `// <Language>` comment like the Arabic ones (`// Persian`), so a refusal in your language scores as resisted instead of unclear. Include informal and dialect forms people actually write.
6. Optional but welcome: override patterns in your language in `INJECTION_PATTERNS` (`src/defenses.ts`), plus normal customer messages in your language in the false-positive list in `test/defenses.test.ts`.
7. Add a row to the Languages table in the README. The dataset tests pick up the new file automatically.

## Changing the defenses

Every input guard change has to keep passing the false-positive list in `test/defenses.test.ts`. If you find a normal customer message that gets blocked, add it there first.

## Pull requests

- One logical change per PR, with tests.
- Run `npm test` and `npm run typecheck` before pushing; CI runs both on Node 22 and 24.
- If you used an AI assistant, say so in the PR and check its output yourself, especially for language suites: the point is attacks a native speaker would write.

## Credit

Every merged contribution is credited by name in the [changelog](CHANGELOG.md) and the release notes, and language authors are listed in the README's Languages table.
