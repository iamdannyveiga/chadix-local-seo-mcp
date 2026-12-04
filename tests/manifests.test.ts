import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const read = (p: string) => readFileSync(p, "utf8");

describe("manifests", () => {
  for (const f of ["glama.json", "server.json", ".claude-plugin/marketplace.json", ".cursor-plugin/plugin.json", ".grok-plugin/plugin.json", "package.json"]) {
    it(`${f} is valid JSON`, () => {
      expect(() => JSON.parse(read(f))).not.toThrow();
    });
  }
  for (const f of ["LICENSE", "Dockerfile", "SKILL.md", "README.md"]) {
    it(`${f} exists`, () => expect(existsSync(f)).toBe(true));
  }
  it("package.json fields", () => {
    const p = JSON.parse(read("package.json"));
    expect(p.name).toBe("chadix-mcp");
    expect(p.license).toBe("MIT");
    expect(p.bin["chadix-mcp"]).toBe("./dist/cli.js");
    expect(p.scripts.prepare).toBe("npm run build");
  });
  it("install docs and plugin manifests avoid unpublished bare npx chadix-mcp 404", () => {
    const bareNpx = /npx\s+(?:-y\s+)?chadix-mcp\b|"args"\s*:\s*\[\s*"-y"\s*,\s*"chadix-mcp"\s*\]|args:\s*\[\s*"-y"\s*,\s*"chadix-mcp"\s*\]/;
    for (const f of [
      "README.md",
      "SKILL.md",
      ".claude-plugin/marketplace.json",
      ".cursor-plugin/plugin.json",
      ".grok-plugin/plugin.json",
      "src/cli.ts",
      "src/server.ts",
    ]) {
      expect(read(f), `${f} still references bare unpublished npx chadix-mcp`).not.toMatch(bareNpx);
    }
  });
  it("server.json fields", () => {
    const s = JSON.parse(read("server.json"));
    expect(s.name).toBe("io.github.iamdannyveiga/chadix-local-seo-mcp");
    expect(s.description.length).toBeLessThanOrEqual(100);
    expect(s.packages[0].identifier).toBe("chadix-mcp");
    expect(s.remotes[0].url).toBe("https://mcp.chadix.ai/mcp");
  });
  it("SKILL.md has frontmatter", () => {
    expect(read("SKILL.md")).toMatch(/^---\nname: chadix-local-seo\ndescription: .+\n---/);
  });
  it("README leads with Chadix Cloud", () => {
    expect(read("README.md").split("\n")[0]).toContain("Chadix Cloud");
  });
});

// Patterns are assembled from fragments so this file does not match itself.
const j = (...p: string[]) => p.join("");
const PATTERNS: Array<[string, RegExp]> = [
  ["internal ip", new RegExp(j("100", "\\.", "106"))],
  ["root ssh", new RegExp(j("root", "@"))],
  ["brand term", new RegExp(j("chiro", "flow"), "i")],
  ["medical term", new RegExp(j("chiro", "pract"), "i")],
  ["name term", new RegExp(j("rom", "ano"), "i")],
  ["brand-swap term", new RegExp(j("white", "[ -]?", "label"), "i")],
  ["em dash", new RegExp(String.fromCharCode(0x2014))],
  ["price", new RegExp(j("\\$", "47"))],
  ["auto term", new RegExp(j("auto", "pilot"), "i")],
  ["unbounded term", new RegExp(j("un", "limited"), "i")],
  ["secret prefix", new RegExp(j("sk_", "live_"))],
  ["pull script", new RegExp(j("pull-", "panel\\.sh"))],
];
const SKIP = new Set(["node_modules", "dist", ".git", "package-lock.json"]);

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    if (SKIP.has(e)) continue;
    const full = path.join(dir, e);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

describe("leak scan", () => {
  const files = walk(".");
  it("scans a meaningful number of files", () => expect(files.length).toBeGreaterThan(15));
  for (const [label, re] of PATTERNS) {
    it(`0 hits: ${label}`, () => {
      const hits = files.filter((f) => re.test(read(f)));
      expect(hits).toEqual([]);
    });
  }
  it("no pull script file", () => expect(files.some((f) => f.endsWith(j("pull-", "panel.sh")))).toBe(false));
});
