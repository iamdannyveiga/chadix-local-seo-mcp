---
name: chadix-local-seo
description: Run local SEO and AI visibility audits for local service businesses: Google Maps SOP, ChatGPT/AI search readiness (robots.txt, llms.txt, schema), and a market snapshot. Uses the live Chadix Cloud MCP at https://mcp.chadix.ai/mcp or local stdio via npx -y github:iamdannyveiga/chadix-local-seo-mcp.
---

# Chadix Local SEO

Use this skill when asked to audit or improve a local business's Google Maps ranking or visibility in AI search (ChatGPT, Perplexity, Claude, Gemini).

## Setup

Remote MCP (zero install, free key at https://mcp.chadix.ai):

```
https://mcp.chadix.ai/mcp
```

Local stdio (no key needed):

```
npx -y github:iamdannyveiga/chadix-local-seo-mcp
```

Local stdio with Chadix Cloud bridge (61-pin grid scans, free key at https://mcp.chadix.ai):

```
npx -y github:iamdannyveiga/chadix-local-seo-mcp --key chk_free_YOUR_KEY
```

or connect directly to the remote MCP: `https://mcp.chadix.ai/mcp` with header `Authorization: Bearer chk_free_YOUR_KEY`.

## Workflow

1. Call `inspect_site_ai_readiness` with the business website URL. Report the 0-100 score and list the fixes in priority order.
2. Call `audit_local_seo_checklist` and walk the owner through the 10-step Google Maps + AI SOP, marking each step done or missing.
3. Call `check_ai_visibility_playbook` to explain the benchmark: 29% Maps top-3 overlap, 79% non-top-3 picks, 2.5x website lift.
4. Call `market_snapshot` with the niche, town or state to compare against bundled market data.
5. If a key is configured, call `free_map_grid_teardown` for a grid-based view of the market.

## Optional Cloud login

The local tools need no login. To link Chadix Cloud, the user can run `chadix-mcp login` (browser PKCE flow, token saved with mode 0600) and check it with `chadix-mcp whoami`.

## Rules

- Only public http(s) URLs are inspected. Private, local and reserved addresses are blocked by design.
- Give plain-English fixes. Do not promise specific rankings.
- More at https://chadix.ai
