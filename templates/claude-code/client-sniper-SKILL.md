---
name: chadix-client-sniper
description: Agentic GBP no-website client acquisition workflow using the 9 V3 Chadix MCP tools on mcp.chadix.ai and /p/[token] pitch plans.
---

# Chadix Client Sniper

Chadix is the Agentic Local SEO & Client-Acquisition Execution Layer for AI Agents. Use this skill to find local businesses with a Google Business Profile but no website, diagnose their gaps, and prepare a pitch and cold outreach.

## Try it first (no login)

- Client Finder demo: https://os.chadix.ai/demo/client-finder
- Sample pitch plan: https://os.chadix.ai/p/demo-61-pin
- Dashboard demo: https://os.chadix.ai/demo/dashboard
- Ad and social spy demo: https://os.chadix.ai/demo/spy

Founders Waitlist for the Dec 15 launch: https://os.chadix.ai/founders (waitlist only, no live checkout).

## Setup

Get a free key at https://mcp.chadix.ai, then connect the remote MCP endpoint `https://mcp.chadix.ai/mcp`.

- Claude Code: `claude mcp add --transport http chadix-local-seo https://mcp.chadix.ai/mcp`
- Cursor: add an MCP server with URL `https://mcp.chadix.ai/mcp` and header `Authorization: Bearer chk_free_YOUR_KEY`.
- OpenClaw: `openclaw mcp set chadix-local-seo '{"url":"https://mcp.chadix.ai/mcp","headers":{"Authorization":"Bearer chk_free_YOUR_KEY"}}'`
- Local stdio alternative: `npx -y github:iamdannyveiga/chadix-local-seo-mcp#v0.2.0`

## The 9 V3 remote MCP tools

| Tool | Use |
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

## The 5-step client-sniper loop

1. **Prospect no-website GBPs.** Call `prospect_search` with the niche and city, then `market_snapshot` for market context. Pick the strongest no-website close signals.
2. **Diagnose AI + Maps gaps.** Call `ai_why_rank` for the 5-engine breakdown, `audit_local_seo_checklist` for the Maps SOP, and `check_ai_visibility_playbook` for the niche and town citation plan.
3. **Teardown competitors and ads.** Call `competitor_xray` for the local competitor teardown and `ad_social_spy` for ad and social angles plus 3 counter-angle hooks.
4. **Generate a shareable `/p/[token]` pitch plan.** Call `free_map_grid_teardown` to queue the grid teardown, and show the prospect the format with https://os.chadix.ai/p/demo-61-pin.
5. **Prepare cold outreach.** Call `push_to_cold_email_prep` to get the payload, merge variables and CSV row for Instantly, Smartlead, EmailBison or GHL.

## Rules

- Only public business information. Do not promise specific rankings.
- The Founders Waitlist is not a checkout. Make no purchase claims.
- Automation versions of this loop: `templates/n8n/gbp-no-website-sniper.json` and `templates/make/gbp-pitch-blueprint.json`.
