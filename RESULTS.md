# EasyDigest baseline results

Run on 2026-12-19 with `npm run baseline` (scripts/baseline.ts).
7 pages × 4 tasks per model, using the extension's own prompts, schemas, validation and
one-retry repair, with its default settings (default view: no reasoning, low verbosity; other calls: medium effort).

## Summary

| Model | Tasks | Success | Valid JSON (first reply) | Valid JSON (after ≤1 retry) | Retries used | Median latency | Default view: first text / done (median) | Cost (all tasks) | Cost per page |
|---|---|---|---|---|---|---|---|---|---|
| `gpt-6-luna` | 28 | 28/28 (100%) | 100% | 100% | 0 | 4.1 s | 0.5 s / 4.4 s | $0.0308 | $0.0044 |
| `gpt-5.4-mini` | 28 | 28/28 (100%) | 100% | 100% | 0 | 3.6 s | 0.7 s / 3.3 s | $0.2582 | $0.0369 |

**Success** means the call returned a reply that passed schema validation (after at most one retry) and the
task check passed: the default view has the expected number of points for the page length and at least 80% of
its source quotes are found verbatim on the page; deepen returns every requested point with at least 2 blocks.
**Valid JSON** means the reply parsed and matched the JSON schema (types, required fields, no extra fields,
array sizes, enums, no empty strings, every point id exactly once). **Cost** uses OpenAI standard-tier prices per
1M tokens (input / cached input / output; reasoning tokens count as output):
- `gpt-6-luna`: $0.1 / $0.01 / $0.5
- `gpt-5.4-mini`: $0.75 / $0.075 / $4.5
- Source: https://developers.openai.com/api/docs/pricing

## By task

| Model | Task | Success | Valid JSON (first reply) | Median latency | Mean tokens in / out | Cost |
|---|---|---|---|---|---|---|
| `gpt-6-luna` | default view | 7/7 | 100% | 4.4 s | 7845 / 717 | $0.0080 |
| `gpt-6-luna` | zoom-out levels | 7/7 | 100% | 1.6 s | 7737 / 189 | $0.0061 |
| `gpt-6-luna` | point details | 7/7 | 100% | 4.6 s | 8210 / 801 | $0.0086 |
| `gpt-6-luna` | deepen +2 | 7/7 | 100% | 4.0 s | 8264 / 693 | $0.0082 |
| `gpt-5.4-mini` | default view | 7/7 | 100% | 3.3 s | 7845 / 676 | $0.0625 |
| `gpt-5.4-mini` | zoom-out levels | 7/7 | 100% | 1.8 s | 7737 / 276 | $0.0493 |
| `gpt-5.4-mini` | point details | 7/7 | 100% | 4.6 s | 8209 / 836 | $0.0694 |
| `gpt-5.4-mini` | deepen +2 | 7/7 | 100% | 4.8 s | 8255 / 1068 | $0.0770 |

Every single task (page, tokens, notes) is in `bench/baseline-results.json`.

## Pages

- `fixture:article.html` (local test article) — 862 words
- https://en.wikipedia.org/wiki/Sourdough — 7763 words
- https://paulgraham.com/greatwork.html — 10536 words
- https://martinfowler.com/articles/microservices.html — 5362 words
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — 4546 words
- https://www.anthropic.com/research/building-effective-agents — 2698 words
- https://lilianweng.github.io/posts/2023-06-23-agent/ — 6291 words
