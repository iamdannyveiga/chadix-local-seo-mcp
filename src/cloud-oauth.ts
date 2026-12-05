import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";

export const DEFAULT_ISSUER = "https://mcp.chadix.ai";
export const CLIENT_NAME = "chadix-local-seo-mcp";

export interface TokenFile {
  access_token: string;
  issuer: string;
  mode: "proxy";
  saved_at: string;
}

const b64url = (b: Buffer): string => b.toString("base64url");

/** RFC 7636 PKCE: 32 random bytes -> 43 char verifier, S256 challenge. */
export function generatePkce(): { verifier: string; challenge: string; method: "S256" } {
  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  return { verifier, challenge, method: "S256" };
}

export function buildAuthorizeUrl(o: {
  issuer: string;
  clientId: string;
  redirectUri: string;
  challenge: string;
  state: string;
}): string {
  const base = o.issuer.replace(/\/+$/, "");
  const q = new URLSearchParams({
    response_type: "code",
    client_id: o.clientId,
    redirect_uri: o.redirectUri,
    code_challenge: o.challenge,
    code_challenge_method: "S256",
    state: o.state,
    mode: "proxy",
  });
  return `${base}/oauth/authorize?${q.toString()}`;
}

export function tokenFilePath(): string {
  return path.join(process.env.CHADIX_CONFIG_DIR || path.join(os.homedir(), ".config", "chadix-mcp"), "token.json");
}

export function saveTokenFile(data: { access_token: string; issuer: string }, file = tokenFilePath()): TokenFile {
  const dir = path.dirname(file);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const rec: TokenFile = { access_token: data.access_token, issuer: data.issuer, mode: "proxy", saved_at: new Date().toISOString() };
  writeFileSync(file, JSON.stringify(rec, null, 2) + "\n", { mode: 0o600 });
  chmodSync(file, 0o600);
  return rec;
}

export function readTokenFile(file = tokenFilePath()): TokenFile | null {
  if (!existsSync(file)) return null;
  try {
    const j = JSON.parse(readFileSync(file, "utf8"));
    if (typeof j.access_token !== "string" || typeof j.issuer !== "string") return null;
    return { access_token: j.access_token, issuer: j.issuer, mode: "proxy", saved_at: String(j.saved_at ?? "") };
  } catch {
    return null;
  }
}

export function maskToken(t: string): string {
  return t.length <= 8 ? "****" : `${t.slice(0, 4)}...${t.slice(-2)}`;
}

type Fetch = typeof fetch;

export async function login(opts: {
  issuer: string;
  print: (s: string) => void;
  fetchImpl?: Fetch;
  timeoutMs?: number;
  file?: string;
}): Promise<TokenFile> {
  const f = opts.fetchImpl ?? fetch;
  const issuer = opts.issuer.replace(/\/+$/, "");
  const { verifier, challenge } = generatePkce();
  const state = b64url(randomBytes(16));

  let server!: Server;
  const result = new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for browser callback")), opts.timeoutMs ?? 300_000);
    server = createServer((req, res) => {
      const u = new URL(req.url ?? "/", "http://127.0.0.1");
      if (u.pathname !== "/callback") {
        res.writeHead(404).end();
        return;
      }
      const code = u.searchParams.get("code");
      const ok = code && u.searchParams.get("state") === state;
      res.writeHead(ok ? 200 : 400, { "content-type": "text/plain" });
      res.end(ok ? "Chadix login complete. You can close this tab." : "Login failed: invalid state or code.");
      clearTimeout(timer);
      if (ok) resolve(code);
      else reject(new Error("Callback state mismatch or missing code"));
    });
  });
  result.catch(() => {});
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  try {
    const port = (server.address() as AddressInfo).port;
    const redirectUri = `http://127.0.0.1:${port}/callback`;
    const reg = await f(`${issuer}/oauth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ redirect_uris: [redirectUri], client_name: CLIENT_NAME, mode: "proxy" }),
    });
    if (!reg.ok) throw new Error(`Registration failed (HTTP ${reg.status})`);
    const { client_id } = (await reg.json()) as { client_id: string };
    opts.print(`Open this URL in your browser to sign in:\n${buildAuthorizeUrl({ issuer, clientId: client_id, redirectUri, challenge, state })}\n`);
    const code = await result;
    const tok = await f(`${issuer}/oauth/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri, client_id, code_verifier: verifier }).toString(),
    });
    if (!tok.ok) throw new Error(`Token exchange failed (HTTP ${tok.status})`);
    const { access_token } = (await tok.json()) as { access_token?: string };
    if (!access_token) throw new Error("Token response missing access_token");
    return saveTokenFile({ access_token, issuer }, opts.file);
  } finally {
    server.close();
  }
}

export async function whoami(opts: { issuer?: string; fetchImpl?: Fetch; file?: string } = {}): Promise<string> {
  const f = opts.fetchImpl ?? fetch;
  const rec = readTokenFile(opts.file);
  const token = process.env.CHADIX_CLOUD_TOKEN || rec?.access_token;
  if (!token) return "Not logged in. Run: chadix-mcp login";
  const issuer = (opts.issuer || rec?.issuer || DEFAULT_ISSUER).replace(/\/+$/, "");
  const r = await f(`${issuer}/oauth/proxy/status`, { headers: { authorization: `Bearer ${token}` } });
  const body = (await r.text()).split(token).join(maskToken(token));
  return `Issuer: ${issuer}\nToken: ${maskToken(token)}\nStatus: HTTP ${r.status}\n${body}`.trimEnd();
}
