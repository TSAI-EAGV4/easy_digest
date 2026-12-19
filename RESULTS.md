# EasyDigest baseline results

Run on 2026-12-19 with `npm run baseline` (scripts/baseline.ts).
7 pages × 4 tasks per model (models: gpt-6-luna, gpt-5.4-mini, claude-haiku-5-5), using the extension's own prompts, schemas, validation and
one-retry repair, with its default settings (default view: no reasoning, low verbosity; other calls: medium effort).

## Summary

| Model | Tasks | Success | Valid JSON (first reply) | Valid JSON (after ≤1 retry) | Retries used | Median latency | Default view: first text / done (median) | Cost (all tasks) | Cost per page |
|---|---|---|---|---|---|---|---|---|---|
| `gpt-6-luna` | 28 | 28/28 (100%) | 100% | 100% | 0 | 4.2 s | 0.6 s / 4.5 s | $0.0319 | $0.0046 |
| `gpt-5.4-mini` | 28 | 28/28 (100%) | 100% | 100% | 0 | 3.3 s | 0.7 s / 2.9 s | $0.1634 | $0.0233 |
| `claude-haiku-5-5` | 28 | 28/28 (100%) | 100% | 100% | 0 | 6.1 s | 1.1 s / 5.7 s | $0.0578 | $0.0083 |

**Success** means the call returned a reply that passed schema validation (after at most one retry) and the
task check passed: the default view has the expected number of points for the page length and at least 80% of
its source quotes are found verbatim on the page; deepen returns every requested point with at least 2 blocks.
**Valid JSON** means the reply parsed and matched the JSON schema (types, required fields, no extra fields,
array sizes, enums, no empty strings, every point id exactly once). **Cost** uses standard-tier prices per
1M tokens (input / cached input / output; reasoning tokens count as output):
- `gpt-6-luna`: $0.1 / $0.01 / $0.5
- `gpt-5.4-mini`: $0.75 / $0.075 / $4.5
- `claude-haiku-5-5`: $0.1 / $0.01 / $0.5
- Sources: https://developers.openai.com/api/docs/pricing, https://platform.claude.com/docs/en/about-claude/pricing

## By task

| Model | Task | Success | Valid JSON (first reply) | Median latency | Mean tokens in / out | Cost |
|---|---|---|---|---|---|---|
| `gpt-6-luna` | default view | 7/7 | 100% | 4.5 s | 7845 / 791 | $0.0083 |
| `gpt-6-luna` | zoom-out levels | 7/7 | 100% | 1.8 s | 7737 / 260 | $0.0063 |
| `gpt-6-luna` | point details | 7/7 | 100% | 4.9 s | 8231 / 911 | $0.0090 |
| `gpt-6-luna` | deepen +2 | 7/7 | 100% | 3.9 s | 8278 / 728 | $0.0083 |
| `gpt-5.4-mini` | default view | 7/7 | 100% | 2.9 s | 7845 / 658 | $0.0266 |
| `gpt-5.4-mini` | zoom-out levels | 7/7 | 100% | 1.9 s | 7737 / 260 | $0.0488 |
| `gpt-5.4-mini` | point details | 7/7 | 100% | 4.1 s | 8197 / 793 | $0.0442 |
| `gpt-5.4-mini` | deepen +2 | 7/7 | 100% | 4.6 s | 8242 / 1000 | $0.0438 |
| `claude-haiku-5-5` | default view | 7/7 | 100% | 5.7 s | 12153 / 1127 | $0.0125 |
| `claude-haiku-5-5` | zoom-out levels | 7/7 | 100% | 2.1 s | 11905 / 225 | $0.0091 |
| `claude-haiku-5-5` | point details | 7/7 | 100% | 15.8 s | 12675 / 3580 | $0.0214 |
| `claude-haiku-5-5` | deepen +2 | 7/7 | 100% | 9.1 s | 12844 / 1678 | $0.0149 |

Every single task (page, tokens, notes) is in `bench/baseline-results.json`.

## Pages

- `fixture:article.html` (local test article) — 862 words
- https://en.wikipedia.org/wiki/Sourdough — 7763 words
- https://paulgraham.com/greatwork.html — 10536 words
- https://martinfowler.com/articles/microservices.html — 5362 words
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — 4546 words
- https://www.anthropic.com/research/building-effective-agents — 2698 words
- https://lilianweng.github.io/posts/2023-06-23-agent/ — 6291 words
