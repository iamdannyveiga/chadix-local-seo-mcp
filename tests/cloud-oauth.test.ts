import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { generatePkce, buildAuthorizeUrl, saveTokenFile, readTokenFile, whoami, maskToken } from "../src/cloud-oauth.js";

describe("cloud oauth helpers", () => {
  it("PKCE S256", () => {
    const p = generatePkce();
    expect(p.verifier).toMatch(/^[A-Za-z0-9_-]{43,128}$/);
    expect(p.challenge).toBe(createHash("sha256").update(p.verifier).digest("base64url"));
    expect(p.method).toBe("S256");
    expect(generatePkce().verifier).not.toBe(p.verifier);
  });
  it("authorize url params", () => {
    const u = new URL(buildAuthorizeUrl({ issuer: "https://mcp.chadix.ai/", clientId: "c1", redirectUri: "http://127.0.0.1:5/callback", challenge: "abc", state: "st" }));
    expect(u.origin + u.pathname).toBe("https://mcp.chadix.ai/oauth/authorize");
    expect(u.searchParams.get("mode")).toBe("proxy");
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.searchParams.get("code_challenge")).toBe("abc");
    expect(u.searchParams.get("state")).toBe("st");
    expect(u.searchParams.get("redirect_uri")).toBe("http://127.0.0.1:5/callback");
  });
  it("token file 0600 in 0700 dir, roundtrip", () => {
    const f = path.join(mkdtempSync(path.join(os.tmpdir(), "cx-")), "cfg", "token.json");
    saveTokenFile({ access_token: "tok_1234567890", issuer: "https://mcp.chadix.ai" }, f);
    expect(statSync(f).mode & 0o777).toBe(0o600);
    expect(statSync(path.dirname(f)).mode & 0o777).toBe(0o700);
    const r = readTokenFile(f)!;
    expect(r.access_token).toBe("tok_1234567890");
    expect(r.mode).toBe("proxy");
    expect(JSON.parse(readFileSync(f, "utf8")).saved_at).toBeTruthy();
    expect(readTokenFile(f + ".missing")).toBeNull();
  });
  it("whoami sends bearer but never prints full token", async () => {
    const f = path.join(mkdtempSync(path.join(os.tmpdir(), "cx-")), "token.json");
    saveTokenFile({ access_token: "tok_secretsecret99", issuer: "https://mcp.chadix.ai" }, f);
    let seen = "";
    const fake = (async (url: string, init: any) => {
      seen = `${url}|${init.headers.authorization}`;
      return new Response("echo tok_secretsecret99", { status: 200 });
    }) as unknown as typeof fetch;
    const out = await whoami({ fetchImpl: fake, file: f });
    expect(seen).toBe("https://mcp.chadix.ai/oauth/proxy/status|Bearer tok_secretsecret99");
    expect(out).not.toContain("tok_secretsecret99");
    expect(out).toContain(maskToken("tok_secretsecret99"));
  });
});

describe("plugin manifests pin release tag", () => {
  for (const f of [".claude-plugin/marketplace.json", ".cursor-plugin/plugin.json", ".grok-plugin/plugin.json"]) {
    it(`${f} pins #v0.2.0`, () => {
      const t = readFileSync(f, "utf8");
      expect(t).toContain("github:iamdannyveiga/chadix-local-seo-mcp#v0.2.0");
      expect(t).not.toMatch(/github:iamdannyveiga\/chadix-local-seo-mcp"/);
      expect(t).not.toMatch(/#main/);
    });
  }
  it("versions are 0.2.0", () => {
    expect(JSON.parse(readFileSync("package.json", "utf8")).version).toBe("0.2.0");
    const s = JSON.parse(readFileSync("server.json", "utf8"));
    expect(s.version).toBe("0.2.0");
    expect(s.packages[0].version).toBe("0.2.0");
  });
});
