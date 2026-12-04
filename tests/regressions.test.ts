import { describe, it, expect, vi, afterEach } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { inspectSiteAiReadiness } from "../src/inspector.js";
import { SsrfError } from "../src/ssrf.js";
import { createServer } from "../src/server.js";

const publicResolver = async () => [{ address: "93.184.216.34", family: 4 }];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Wave A QA regressions", () => {
  it("inspectSiteAiReadiness re-throws SsrfError on 302 redirect to 127.0.0.1", async () => {
    const mockFetch = async () =>
      new Response("", {
        status: 302,
        headers: { location: "http://127.0.0.1:8080/admin" },
      });

    await expect(
      inspectSiteAiReadiness("https://example.com", mockFetch as typeof fetch, publicResolver),
    ).rejects.toThrow(SsrfError);
  });

  it("free_map_grid_teardown exposes identical A2 inputSchema on both keyed and non-keyed servers", async () => {
    for (const opts of [{}, { key: "chk_free_test123", endpoint: "https://mcp.chadix.ai/mcp" }]) {
      const server = createServer(opts);
      const client = new Client({ name: "test-client", version: "0.1.0" });
      const [cT, sT] = InMemoryTransport.createLinkedPair();
      await Promise.all([server.connect(sT), client.connect(cT)]);

      const { tools } = await client.listTools();
      const tool = tools.find((t) => t.name === "free_map_grid_teardown");
      expect(tool).toBeDefined();
      const props = (tool!.inputSchema as { properties?: Record<string, unknown>; required?: string[] }).properties ?? {};
      const required = (tool!.inputSchema as { required?: string[] }).required ?? [];
      expect(Object.keys(props).sort()).toEqual(["business_name", "city", "keyword", "state"]);
      expect([...required].sort()).toEqual(["business_name", "city", "state"]);

      await Promise.all([client.close(), server.close()]);
    }
  });

  it("keyed free_map_grid_teardown forwards exact { business_name, city, state, keyword } payload to cloud bridge", async () => {
    let capturedBody: Record<string, unknown> | null = null;
    let capturedAuth: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        const hdrs = (init?.headers ?? {}) as Record<string, string>;
        capturedAuth = hdrs.Authorization ?? hdrs.authorization ?? null;
        capturedBody = JSON.parse(String(init?.body ?? "{}"));
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            result: { content: [{ type: "text", text: "queued" }] },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );

    const server = createServer({ key: "chk_free_test123", endpoint: "https://mcp.chadix.ai/mcp" });
    const client = new Client({ name: "test-client", version: "0.1.0" });
    const [cT, sT] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(sT), client.connect(cT)]);

    const res = await client.callTool({
      name: "free_map_grid_teardown",
      arguments: {
        business_name: "Summit Roofing Co",
        city: "Austin",
        state: "TX",
        keyword: "roof repair",
      },
    });
    expect(res.isError).not.toBe(true);
    expect(capturedAuth).toBe("Bearer chk_free_test123");
    expect((capturedBody as { params?: { arguments?: Record<string, unknown> } })?.params?.arguments).toEqual({
      business_name: "Summit Roofing Co",
      city: "Austin",
      state: "TX",
      keyword: "roof repair",
    });

    await Promise.all([client.close(), server.close()]);
  });
});
