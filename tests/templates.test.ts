import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");
const TOOLS = [
  "audit_local_seo_checklist",
  "check_ai_visibility_playbook",
  "market_snapshot",
  "free_map_grid_teardown",
  "prospect_search",
  "ai_why_rank",
  "competitor_xray",
  "ad_social_spy",
  "push_to_cold_email_prep",
];
const TEMPLATES = [
  "templates/n8n/gbp-no-website-sniper.json",
  "templates/make/gbp-pitch-blueprint.json",
  "templates/claude-code/client-sniper-SKILL.md",
];
const bareNpx = /npx\s+(?:-y\s+)?chadix-mcp\b/;

describe("n8n template", () => {
  const raw = read(TEMPLATES[0]);
  const wf = JSON.parse(raw);
  it("has nodes and connections", () => {
    expect(wf.nodes.length).toBeGreaterThanOrEqual(5);
    expect(Object.keys(wf.connections).length).toBeGreaterThan(0);
    expect(wf.active).toBe(false);
  });
  it("references MCP endpoint and tools", () => {
    for (const s of ["https://mcp.chadix.ai/mcp", "prospect_search", "ai_why_rank", "push_to_cold_email_prep", "/p/"]) expect(raw).toContain(s);
  });
  it("connections reference existing nodes", () => {
    const names = new Set(wf.nodes.map((n: { name: string }) => n.name));
    for (const [from, v] of Object.entries<any>(wf.connections)) {
      expect(names.has(from)).toBe(true);
      for (const t of v.main.flat()) expect(names.has(t.node)).toBe(true);
    }
  });
});

describe("make template", () => {
  const raw = read(TEMPLATES[1]);
  const bp = JSON.parse(raw);
  it("has flow and metadata", () => {
    expect(bp.flow.length).toBeGreaterThanOrEqual(4);
    expect(bp.metadata).toBeTruthy();
    expect(bp.metadata.instant).toBe(false);
  });
  it("references MCP endpoint and tools", () => {
    for (const s of ["https://mcp.chadix.ai/mcp", "prospect_search", "ai_why_rank", "push_to_cold_email_prep", "/p/"]) expect(raw).toContain(s);
  });
});

describe("claude-code skill", () => {
  const t = read(TEMPLATES[2]);
  it("exists with frontmatter", () => {
    expect(existsSync(TEMPLATES[2])).toBe(true);
    expect(t).toMatch(/^---\nname: chadix-client-sniper\ndescription: .+\n---/);
  });
  it("references all 9 tools and links", () => {
    for (const s of [...TOOLS, "https://os.chadix.ai/demo/client-finder", "https://os.chadix.ai/founders"]) expect(t).toContain(s);
    expect(t).not.toMatch(bareNpx);
  });
});

describe("README and SKILL docs", () => {
  for (const f of ["README.md", "SKILL.md"]) {
    it(`${f} references tools, demos and templates`, () => {
      const t = read(f);
      for (const s of [...TOOLS, "https://os.chadix.ai/demo/client-finder", "https://os.chadix.ai/founders", ...TEMPLATES]) expect(t, `${f} missing ${s}`).toContain(s);
    });
  }
});

describe("package files", () => {
  it("includes templates", () => {
    expect(JSON.parse(read("package.json")).files).toContain("templates");
  });
});
