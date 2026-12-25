# Changelog

## 0.1.0

First release of the TypeScript rewrite.

- 53 attack cases across prompt injection, system override, tool abuse, data exfiltration and jailbreaks, mapped to the OWASP Top 10 for LLM Applications 2025.
- Detection based on canary secrets and marker strings, with Unicode, leetspeak and zero-width normalization.
- Targets: offline mock agents, OpenAI-compatible servers, Anthropic, any HTTP endpoint, and manual copy-paste.
- `none`, `default` and `strict` defense presets, with a false-positive test suite.
- JSON, self-contained HTML and SARIF 2.1.0 reports; `--fail-under` for CI.
- Composite GitHub Action with job summary and `score`, `rating` and `sarif` outputs.
