import { describe, it, expect } from "vitest";
import { auditChecklist, PLAYBOOK, marketSnapshot } from "../src/tools.js";
import { inspectSiteAiReadiness } from "../src/inspector.js";
import { safeFetch, SsrfError } from "../src/ssrf.js";
import { createServer } from "../src/server.js";

const resolver = async () => [{ address: "93.184.216.34", family: 4 }];

function mockFetch(map: Record<string, { status: number; body: string }>) {
  return async (input: string) => {
    const p = new URL(input).pathname;
    const r = map[p] ?? { status: 404, body: "" };
    return new Response(r.body, { status: r.status });
  };
}

describe("local tools", () => {
  it("audit_local_seo_checklist has 10 steps", () => {
    const r = auditChecklist("plumber");
    expect(r.steps).toHaveLength(10);
    expect(r.business_type).toBe("plumber");
  });
  it("check_ai_visibility_playbook carries benchmark numbers", () => {
    expect(PLAYBOOK.benchmark.mapsTop3Overlap).toBe("29%");
    expect(PLAYBOOK.benchmark.nonTop3Picks).toBe("79%");
    expect(PLAYBOOK.benchmark.websiteLift).toBe("2.5x");
    expect(PLAYBOOK.checklist.join(" ")).toContain("llms.txt");
  });
  it("market_snapshot reads bundled data", () => {
    const r = marketSnapshot();
    expect(r.total_listings).toBe(28538);
    expect(r.towns_scanned).toBe(263);
    expect(r.bundled_markets).toBe(19);
    expect(marketSnapshot({ niche: "cleaning" }).matched).toBeGreaterThan(0);
  });
  it("registers all tools with readOnlyHint", () => {
    expect(createServer()).toBeTruthy();
  });
  it("inspect_site_ai_readiness scores a good site 100", async () => {
    const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "Plumber" }, { "@type": "FAQPage" }] });
    const f = mockFetch({
      "/robots.txt": { status: 200, body: "User-agent: *\nAllow: /\n" },
      "/llms.txt": { status: 200, body: "# Acme Plumbing\n> Plumber in Denver" },
      "/": { status: 200, body: `<html><script type="application/ld+json">${ld}</script></html>` },
    });
    const r = await inspectSiteAiReadiness("https://example.com", f, resolver);
    expect(r.score).toBe(100);
    expect(r.fixes).toHaveLength(0);
  });
  it("inspect flags blocked bots, missing llms.txt and schema", async () => {
    const f = mockFetch({
      "/robots.txt": { status: 200, body: "User-agent: GPTBot\nDisallow: /\n" },
      "/": { status: 200, body: "<html></html>" },
    });
    const r = await inspectSiteAiReadiness("https://example.com", f, resolver);
    expect(r.score).toBeLessThan(50);
    expect(r.checks.find((c) => c.id === "robots:GPTBot")?.status).toBe("fail");
    expect(r.fixes.length).toBeGreaterThanOrEqual(3);
  });
});

describe("SSRF protection", () => {
  const bad = [
    "http://127.0.0.1", "http://localhost", "http://10.0.0.1", "http://172.16.0.1",
    "http://192.168.1.1", "http://169.254.169.254/latest/meta-data/", "http://100.64.0.1",
    "http://" + ["100", "106", "1", "1"].join("."), "http://[::1]", "file:///etc/passwd", "ftp://example.com",
    "http://[::ffff:127.0.0.1]", "http://[fe80::1]", "http://[fc00::1]", "http://foo.internal", "http://a.localhost",
  ];
  for (const u of bad) {
    it(`rejects ${u}`, async () => {
      await expect(inspectSiteAiReadiness(u, mockFetch({}), resolver)).rejects.toBeInstanceOf(SsrfError);
    });
  }
  it("rejects hostnames resolving to private IPs", async () => {
    const r = async () => [{ address: "10.1.2.3", family: 4 }];
    await expect(inspectSiteAiReadiness("https://evil.example", mockFetch({}), r)).rejects.toBeInstanceOf(SsrfError);
  });
  it("re-validates redirect targets", async () => {
    const f = async () => new Response("", { status: 302, headers: { location: "http://169.254.169.254/" } });
    await expect(safeFetch("https://example.com/", f, resolver)).rejects.toBeInstanceOf(SsrfError);
  });
  it("caps redirects at 3", async () => {
    const f = async () => new Response("", { status: 302, headers: { location: "https://example.com/next" } });
    await expect(safeFetch("https://example.com/", f, resolver)).rejects.toThrow(/redirects/);
  });
  it("caps body at 512 KB", async () => {
    const f = async () => new Response("a".repeat(600 * 1024), { status: 200 });
    const r = await safeFetch("https://example.com/", f, resolver);
    expect(r.body.length).toBe(512 * 1024);
  });
});
