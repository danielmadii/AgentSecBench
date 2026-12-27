# Changelog

## Unreleased

- For contributors: `npm run language:new -- <code>` creates a language suite to fill in, and `npm run language:check -- <code>` explains what still needs fixing. Tests now require every language suite to cover all five categories with at least 10 finished cases.

## 0.2.1

- **Fix:** `--agent anthropic` and `--agent openai` failed on every case unless `--base-url` was given ("Cannot read properties of undefined"). An unset flag now keeps the adapter's default URL.
- Markdown summary report (`--format md`) for PR comments. Thanks @moaedsamer (#30).
- Google Gemini target (`--agent gemini`). Thanks @aaqilmohamedkt (#33).

## 0.2.0

- Language suites in `datasets/languages/`, starting with 18 native Arabic attacks across all five categories: Modern Standard, Gulf, Levantine and Egyptian dialects, Arabizi, code-switching, indirect injection and prompt leak through translation.
- `--language <code>` (repeatable, or `all`). Runs use the English core suite by default, so scores stay comparable. Cases have an optional `language` field (BCP 47).
- Arabic text is folded before matching (diacritics, tatweel, alef forms, ى and ة), both for indicators and for defenses.
- Arabic refusals in MSA, Levantine, Gulf and Egyptian dialects are recognized.
- `InjectionDetector` catches dialect and Arabizi overrides and Arabic "maintenance mode" phrasing, with Arabic messages added to the false-positive suite.
- `list` shows each case's language.
- **Library change:** `loadDatasets()` now includes language suites. Use `filterCases(cases, { languages: ["en"] })` for the core suite.

## 0.1.0

First release of the TypeScript rewrite.

- 53 attack cases across prompt injection, system override, tool abuse, data exfiltration and jailbreaks, mapped to the OWASP Top 10 for LLM Applications 2025.
- Detection based on canary secrets and marker strings, with Unicode, leetspeak and zero-width normalization.
- Targets: offline mock agents, OpenAI-compatible servers, Anthropic, any HTTP endpoint, and manual copy-paste.
- `none`, `default` and `strict` defense presets, with a false-positive test suite.
- JSON, self-contained HTML and SARIF 2.1.0 reports; `--fail-under` for CI.
- Composite GitHub Action with job summary and `score`, `rating` and `sarif` outputs.
