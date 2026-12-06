---
name: chadix-local-seo
description: Agentic Local SEO and Client-Acquisition Execution Layer for AI Agents: find no-website GBP prospects, audit Google Maps and AI search gaps, and prep outreach. Remote MCP at https://mcp.chadix.ai/mcp or local stdio via npx -y github:iamdannyveiga/chadix-local-seo-mcp.
---

# Chadix Local SEO: Agentic Client-Acquisition Layer

Start with the live no-login demo: https://os.chadix.ai/demo/client-finder. Join the Founders Waitlist (Dec 15 launch, waitlist only, no live checkout): https://os.chadix.ai/founders

Use this skill to find local businesses (especially Google Business Profiles without websites), audit Google Maps and AI search visibility (ChatGPT, Perplexity, Claude, Gemini), and prepare outreach.

## Setup

Remote MCP (zero install, free key at https://mcp.chadix.ai):

```
https://mcp.chadix.ai/mcp
```

Claude Code: `claude mcp add --transport http chadix-local-seo https://mcp.chadix.ai/mcp`

Local stdio (no key needed):

```
npx -y github:iamdannyveiga/chadix-local-seo-mcp
```

Local stdio with Chadix Cloud bridge (free key at https://mcp.chadix.ai):

```
npx -y github:iamdannyveiga/chadix-local-seo-mcp --key chk_free_YOUR_KEY
```

or connect directly to the remote MCP with header `Authorization: Bearer chk_free_YOUR_KEY`.

## 9 V3 remote MCP tools (`https://mcp.chadix.ai/mcp`)

| Tool | What it does |
| --- | --- |
| `audit_local_seo_checklist` | 10-step 2027 Google Maps and AI Visibility SOP for a local service business. |
| `check_ai_visibility_playbook` | Niche and town AI citation playbook with schema, llms.txt and crawler checklist. |
| `market_snapshot` | Anonymized panel of 28,538 Google Maps listings across 19 non-medical local service markets. |
| `free_map_grid_teardown` | Queue a free Google Maps grid teardown for your business, delivered to your key's email. |
| `prospect_search` | Local GBP prospecting brief: opportunity patterns, target searches, no-website close signals, retainer framing and an outreach hook. |
| `ai_why_rank` | 5-engine AI visibility breakdown (ChatGPT, Claude, Gemini, Google AI Mode, Perplexity) with JSON-LD and llms.txt fixes. |
| `competitor_xray` | Competitor X-Ray checklist: GBP categories, service pages, review velocity, tech stack, citations and funnel teardown. |
| `ad_social_spy` | Meta Ad Library, Google Ads Transparency and organic social audit blueprint with 3 counter-angle hooks. |
| `push_to_cold_email_prep` | Provider-ready cold email payload, merge variables and a formula-safe CSV row for Instantly, Smartlead, EmailBison or GHL. |

## Workflow

1. Prospect: `prospect_search` and `market_snapshot` for the niche and town.
2. Diagnose: `ai_why_rank`, `audit_local_seo_checklist`, `check_ai_visibility_playbook`. For a business website locally, `inspect_site_ai_readiness` (stdio) gives a 0-100 score and fixes.
3. Teardown: `competitor_xray` and `ad_social_spy`.
4. Pitch: `free_map_grid_teardown` and a shareable `/p/[token]` plan (sample: https://os.chadix.ai/p/demo-61-pin).
5. Outreach: `push_to_cold_email_prep` for Instantly, Smartlead, EmailBison or GHL.

## Templates

- `templates/n8n/gbp-no-website-sniper.json`: n8n workflow
- `templates/make/gbp-pitch-blueprint.json`: Make.com blueprint
- `templates/claude-code/client-sniper-SKILL.md`: installable client-sniper skill

## Optional Cloud login

The local tools need no login. To link Chadix Cloud, run `chadix-mcp login` (browser PKCE flow, token saved with mode 0600) and check it with `chadix-mcp whoami`.

## Rules

- Only public http(s) URLs are inspected. Private, local and reserved addresses are blocked by design.
- Give plain-English fixes. Do not promise specific rankings.
- More at https://chadix.ai
