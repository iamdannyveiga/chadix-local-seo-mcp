# Chadix Cloud: The 61-Pin AI Visibility & Local SEO Operating System for Agencies

**[Chadix Cloud](https://chadix.ai)** runs 61-pin Google Maps grid scans and AI visibility tracking for agencies and local service businesses. Remote MCP endpoint: **https://mcp.chadix.ai** (free key available).

| Plan | Price |
| --- | --- |
| Founding Agency OS | **$197/mo** |
| Chadix Local | **$97/mo** |

This repo, `chadix-mcp`, is the open-source (MIT) MCP server and CLI. It gives any AI agent four free local tools and an optional bridge to Chadix Cloud.

## Install in 1 step

### Claude Code
```bash
claude mcp add chadix-local-seo -- npx -y chadix-mcp
```
Or add the plugin marketplace: `/plugin marketplace add iamdannyveiga/chadix-local-seo-mcp`

### Cursor
Settings, MCP, add server:
```json
{ "mcpServers": { "chadix-local-seo": { "command": "npx", "args": ["-y", "chadix-mcp"] } } }
```

### Antigravity
Add to your MCP config:
```json
{ "mcpServers": { "chadix-local-seo": { "command": "npx", "args": ["-y", "chadix-mcp"] } } }
```

### OpenClaw
```bash
openclaw mcp set chadix-local-seo '{"command":"npx","args":["-y","chadix-mcp"]}'
```
Or install the skill from [SKILL.md](SKILL.md).

### Hermes
```yaml
mcp_servers:
  chadix-local-seo:
    command: npx
    args: ["-y", "chadix-mcp"]
```

### ChatGPT
Add a custom connector (developer mode) pointing at the remote server: `https://mcp.chadix.ai/mcp`

### Gemini CLI
```bash
gemini mcp add chadix-local-seo npx -y chadix-mcp
```

### npx
```bash
npx chadix-mcp                          # stdio MCP server
npx chadix-mcp --key chk_free_YOUR_KEY  # enable the Chadix Cloud bridge
npx chadix-mcp --help
```

Options: `--key <chk_free_...>` (or env `CHADIX_MCP_KEY`), `--endpoint <url>` (default `https://mcp.chadix.ai/mcp`), `--version`, `--help`.

## Tools

| Tool | What it does |
| --- | --- |
| `audit_local_seo_checklist` | 10-step 2027 Google Maps + AI Visibility SOP |
| `check_ai_visibility_playbook` | 110-market ChatGPT benchmark (29% Maps top-3 overlap, 79% non-top-3 picks, 2.5x website lift) plus schema, `llms.txt` and crawler checklist |
| `inspect_site_ai_readiness` | SSRF-safe public URL check: robots.txt rules for GPTBot, PerplexityBot, OAI-SearchBot, ClaudeBot; `llms.txt`; LocalBusiness and FAQPage JSON-LD; 0-100 score with fixes |
| `market_snapshot` | Bundled snapshot: 28,538 listings across 263 US towns, 19 non-medical local service markets |
| `free_map_grid_teardown` | Optional cloud bridge. With `--key chk_free_...` it calls `https://mcp.chadix.ai/mcp`; without a key it explains how to get a free one |

All four local tools are read-only and work offline except the inspector, which fetches the public site you give it.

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
