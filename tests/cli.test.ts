import { describe, it, expect, beforeAll } from "vitest";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createInterface } from "node:readline";

const CLI = "dist/cli.js";

beforeAll(() => {
  if (!existsSync(CLI)) spawnSync("npm", ["run", "build"], { stdio: "ignore" });
});

describe("cli", () => {
  it("--help prints usage and exits 0", () => {
    const r = spawnSync("node", [CLI, "--help"], { encoding: "utf8" });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("Usage:");
    expect(r.stdout).toContain("--key");
    expect(r.stdout).toContain("--endpoint");
  });
  it("--version prints version", () => {
    const r = spawnSync("node", [CLI, "-v"], { encoding: "utf8" });
    expect(r.stdout.trim()).toBe("0.2.0");
  });
});

describe("stdio MCP round-trip", () => {
  it("initialize, list, call, clean exit", async () => {
    const env = { ...process.env };
    delete env.CHADIX_MCP_KEY;
    const child = spawn("node", [CLI], { stdio: ["pipe", "pipe", "pipe"], env });
    const pending = new Map<number, (m: any) => void>();
    createInterface({ input: child.stdout }).on("line", (line) => {
      const m = JSON.parse(line);
      if (m.id !== undefined) pending.get(m.id)?.(m);
    });
    const send = (m: object) => child.stdin.write(JSON.stringify(m) + "\n");
    const rpc = (id: number, method: string, params: object = {}) =>
      new Promise<any>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`timeout ${method}`)), 10000);
        pending.set(id, (m) => { clearTimeout(t); resolve(m); });
        send({ jsonrpc: "2.0", id, method, params });
      });
    const exited = new Promise<number | null>((r) => child.on("exit", (c) => r(c)));

    const init = await rpc(1, "initialize", {
      protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" },
    });
    expect(init.jsonrpc).toBe("2.0");
    expect(init.result.serverInfo.name).toBe("chadix-local-seo");
    send({ jsonrpc: "2.0", method: "notifications/initialized" });

    const list = await rpc(2, "tools/list");
    const names = list.result.tools.map((t: any) => t.name);
    for (const n of ["audit_local_seo_checklist", "check_ai_visibility_playbook", "inspect_site_ai_readiness", "market_snapshot", "free_map_grid_teardown"]) {
      expect(names).toContain(n);
    }
    const inspect = list.result.tools.find((t: any) => t.name === "inspect_site_ai_readiness");
    expect(inspect.annotations.readOnlyHint).toBe(true);
    expect(inspect.annotations.openWorldHint).toBe(true);

    const ms = await rpc(3, "tools/call", { name: "market_snapshot", arguments: {} });
    expect(JSON.parse(ms.result.content[0].text).total_listings).toBe(28538);
    const au = await rpc(4, "tools/call", { name: "audit_local_seo_checklist", arguments: {} });
    expect(JSON.parse(au.result.content[0].text).steps).toHaveLength(10);
    const bad = await rpc(5, "tools/call", { name: "inspect_site_ai_readiness", arguments: { url: "http://127.0.0.1" } });
    expect(bad.result.isError).toBe(true);

    child.stdin.end();
    const code = await Promise.race([exited, new Promise<string>((r) => setTimeout(() => r("hang"), 5000))]);
    if (code === "hang") child.kill();
    expect(code).toBe(0);
  }, 30000);
});
