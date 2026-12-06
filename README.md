# Chadix Cloud: Agentic Local SEO & Client-Acquisition Execution Layer for AI Agents

**[Chadix Cloud](https://chadix.ai)** gives AI agents the tools to find paying local clients: Google Business Profiles without websites, diagnosed for Google Maps and AI search gaps, with a shareable pitch plan and cold-email-ready outreach. Remote MCP endpoint: **https://mcp.chadix.ai/mcp** (free key available).

## See results first (no login)

- Client Finder: https://os.chadix.ai/demo/client-finder
- Dashboard: https://os.chadix.ai/demo/dashboard
- Ad and social spy: https://os.chadix.ai/demo/spy
- Sample `/p/[token]` pitch plan: https://os.chadix.ai/p/demo-61-pin
- **Founders Waitlist**: https://os.chadix.ai/founders (waitlist open ahead of the Dec 15 launch; no live checkout)

This repo, `chadix-mcp`, is the open-source (MIT) MCP server and CLI. It gives any AI agent free local tools and an optional bridge to Chadix Cloud, plus agentic workflow templates.

## Install in 1 step

### Remote MCP (fastest, zero install)
Connect directly to the hosted Chadix Cloud MCP server (OAuth 2.1 + free API key at https://mcp.chadix.ai):
- Streamable HTTP endpoint: `https://mcp.chadix.ai/mcp`
- Claude Code: `claude mcp add --transport http chadix-local-seo https://mcp.chadix.ai/mcp`
- ChatGPT: Add a custom connector (developer mode) pointing at `https://mcp.chadix.ai/mcp`

### Claude Code (local stdio)
```bash
claude mcp add chadix-local-seo -- npx -y github:iamdannyveiga/chadix-local-seo-mcp
```
Or add the plugin marketplace: `/plugin marketplace add iamdannyveiga/chadix-local-seo-mcp`

### Cursor
Settings, MCP, add server:
```json
{ "mcpServers": { "chadix-local-seo": { "command": "npx", "args": ["-y", "github:iamdannyveiga/chadix-local-seo-mcp"] } } }
```

### Antigravity
Add to your MCP config:
```json
{ "mcpServers": { "chadix-local-seo": { "command": "npx", "args": ["-y", "github:iamdannyveiga/chadix-local-seo-mcp"] } } }
```

### OpenClaw
```bash
openclaw mcp set chadix-local-seo '{"command":"npx","args":["-y","github:iamdannyveiga/chadix-local-seo-mcp"]}'
```
Or install the skill from [SKILL.md](SKILL.md).

### Hermes
```yaml
mcp_servers:
  chadix-local-seo:
    command: npx
    args: ["-y", "github:iamdannyveiga/chadix-local-seo-mcp"]
```

### Gemini CLI
```bash
gemini mcp add chadix-local-seo npx -y github:iamdannyveiga/chadix-local-seo-mcp
```

### npx (run directly from GitHub)
```bash
npx -y github:iamdannyveiga/chadix-local-seo-mcp                          # stdio MCP server
npx -y github:iamdannyveiga/chadix-local-seo-mcp --key chk_free_YOUR_KEY  # enable the Chadix Cloud bridge
npx -y github:iamdannyveiga/chadix-local-seo-mcp --help
```

Options: `--key <chk_free_...>` (or env `CHADIX_MCP_KEY`), `--endpoint <url>` (default `https://mcp.chadix.ai/mcp`), `--version`, `--help`.

### Optional: Cloud OAuth Proxy login
The local stdio server needs no login and works offline. If you want to link it to Chadix Cloud, run:
```bash
npx -y github:iamdannyveiga/chadix-local-seo-mcp login      # opens a PKCE browser flow (add --issuer <url> to override)
npx -y github:iamdannyveiga/chadix-local-seo-mcp whoami     # shows proxy status, never the full token
```
The token is saved to `~/.config/chadix-mcp/token.json` (file mode 0600). `whoami` also honors env `CHADIX_CLOUD_TOKEN`.

## Agentic Workflow Templates (n8n, Make, Claude Code)

| Template | Platform |
| --- | --- |
| [templates/n8n/gbp-no-website-sniper.json](templates/n8n/gbp-no-website-sniper.json) | n8n workflow: prospect search, AI why-rank, `/p/[token]` pitch link, cold email prep, webhook or Slack notify. Set env `CHADIX_MCP_KEY` and `NOTIFY_WEBHOOK_URL`. |
| [templates/make/gbp-pitch-blueprint.json](templates/make/gbp-pitch-blueprint.json) | Make.com scenario blueprint with the same loop. |
| [templates/claude-code/client-sniper-SKILL.md](templates/claude-code/client-sniper-SKILL.md) | Installable skill for Claude Code, Cursor and OpenClaw: the 5-step client-sniper loop. |

## 9 V3 Remote MCP Tools

Live on `https://mcp.chadix.ai/mcp` (free key at https://mcp.chadix.ai):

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

## 4 Local Offline Stdio Tools + Cloud Bridge

Bundled in this MIT package and run locally via `npx -y github:iamdannyveiga/chadix-local-seo-mcp`:

| Tool | What it does |
| --- | --- |
| `audit_local_seo_checklist` | 10-step 2027 Google Maps + AI Visibility SOP |
| `check_ai_visibility_playbook` | 110-market ChatGPT benchmark (29% Maps top-3 overlap, 79% non-top-3 picks, 2.5x website lift) plus schema, `llms.txt` and crawler checklist |
| `inspect_site_ai_readiness` | SSRF-safe public URL check: robots.txt rules for GPTBot, PerplexityBot, OAI-SearchBot, ClaudeBot; `llms.txt`; LocalBusiness and FAQPage JSON-LD; 0-100 score with fixes |
| `market_snapshot` | Bundled snapshot: 28,538 listings across 263 US towns, 19 non-medical local service markets |
| `free_map_grid_teardown` | Optional cloud bridge. With `--key chk_free_...` it calls `https://mcp.chadix.ai/mcp`; without a key it explains how to get a free one |

The local tools are read-only and work offline except the inspector, which fetches the public site you give it.

## SSRF security

`inspect_site_ai_readiness` only fetches public sites:

- Only `http:` and `https:` are allowed.
- `localhost`, `*.localhost`, `*.local`, `*.internal` and cloud metadata hosts are rejected.
- DNS is resolved and every address is checked. Blocked: `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10`, `127.0.0.0/8`, `169.254.0.0/16`, `172.16.0.0/12`, `192.0.0.0/24`, `192.168.0.0/16`, `224.0.0.0/4`, `240.0.0.0/4`, IPv6 `::1`, `::`, `fc00::/7`, `fe80::/10`, and IPv4-mapped IPv6.
- 8 second timeout, at most 3 redirects (each target re-validated), 512 KB body cap.

## Development

```bash
npm install && npm run build && npm test
```

## License

MIT, see [LICENSE](LICENSE). Copyright (c) 2026 Chadix.

## Glama MCP Listing

[![Chadix Local SEO MCP server](https://glama.ai/mcp/servers/iamdannyveiga/chadix-local-seo-mcp/badges/score.svg)](https://glama.ai/mcp/servers/iamdannyveiga/chadix-local-seo-mcp)

Browse tools, check the quality score, or test the server online with MCP Inspector at https://glama.ai/mcp/servers/iamdannyveiga/chadix-local-seo-mcp.
