import { promises as dns } from "node:dns";
import net from "node:net";

export const FETCH_TIMEOUT_MS = 8000;
export const MAX_REDIRECTS = 3;
export const MAX_BODY_BYTES = 512 * 1024;

export class SsrfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfError";
  }
}

export type Resolver = (hostname: string) => Promise<Array<{ address: string; family: number }>>;
export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const defaultResolver: Resolver = (h) => dns.lookup(h, { all: true });

const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal", "169.254.169.254"]);

function ipv4ToInt(ip: string): number {
  return ip.split(".").reduce((acc, p) => acc * 256 + Number(p), 0);
}

const V4_RANGES: Array<[string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];

export function isBlockedIPv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  return V4_RANGES.some(([base, bits]) => {
    const size = 2 ** (32 - bits);
    const start = ipv4ToInt(base);
    return n >= start && n < start + size;
  });
}

/** Expand an IPv6 address into 8 16-bit groups. */
function expandIPv6(ip: string): number[] | null {
  let addr = ip.split("%")[0];
  // embedded dotted IPv4 tail
  const lastColon = addr.lastIndexOf(":");
  const tail = addr.slice(lastColon + 1);
  if (tail.includes(".")) {
    if (!net.isIPv4(tail)) return null;
    const n = ipv4ToInt(tail);
    addr = addr.slice(0, lastColon + 1) + ((n >>> 16) & 0xffff).toString(16) + ":" + (n & 0xffff).toString(16);
  }
  const halves = addr.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  let groups: string[];
  if (halves.length === 2) {
    const fill = 8 - head.length - rest.length;
    if (fill < 0) return null;
    groups = [...head, ...Array(fill).fill("0"), ...rest];
  } else {
    groups = head;
  }
  if (groups.length !== 8) return null;
  const out = groups.map((g) => parseInt(g, 16));
  return out.some((x) => Number.isNaN(x) || x < 0 || x > 0xffff) ? null : out;
}

export function isBlockedIPv6(ip: string): boolean {
  const g = expandIPv6(ip);
  if (!g) return true; // unparseable: fail closed
  if (g.every((x) => x === 0)) return true; // ::
  if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return true; // ::1
  if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7
  if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10
  if ((g[0] & 0xff00) === 0xff00) return true; // multicast
  // IPv4-mapped ::ffff:a.b.c.d and IPv4-compatible ::a.b.c.d
  if (g.slice(0, 5).every((x) => x === 0) && (g[5] === 0xffff || g[5] === 0)) {
    const v4 = `${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`;
    return isBlockedIPv4(v4);
  }
  return false;
}

export function isBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) return isBlockedIPv4(ip);
  if (net.isIPv6(ip)) return isBlockedIPv6(ip);
  return true;
}

function isBlockedHostname(host: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, "");
  return (
    BLOCKED_HOSTS.has(h) ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  );
}

/** Throws SsrfError unless the URL is a public http(s) URL. Returns the parsed URL. */
export async function assertSafePublicUrl(raw: string, resolver: Resolver = defaultResolver): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new SsrfError("Invalid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SsrfError(`Blocked scheme: ${url.protocol}`);
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isBlockedHostname(host)) throw new SsrfError(`Blocked hostname: ${host}`);
  if (net.isIP(host)) {
    if (isBlockedIp(host)) throw new SsrfError(`Blocked IP address: ${host}`);
    return url;
  }
  let addrs: Array<{ address: string; family: number }>;
  try {
    addrs = await resolver(host);
  } catch {
    throw new SsrfError(`DNS lookup failed for ${host}`);
  }
  if (!addrs.length) throw new SsrfError(`No DNS records for ${host}`);
  for (const a of addrs) {
    if (isBlockedIp(a.address)) throw new SsrfError(`Hostname ${host} resolves to blocked address ${a.address}`);
  }
  return url;
}

async function readCapped(res: Response, max: number): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      const keep = value.byteLength - (total - max);
      if (keep > 0) chunks.push(value.slice(0, keep));
      await reader.cancel().catch(() => undefined);
      break;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export interface SafeResponse {
  status: number;
  finalUrl: string;
  body: string;
}

/** Fetch with SSRF validation on every hop, 8s timeout, 3 redirects max, 512 KB body cap. */
export async function safeFetch(
  rawUrl: string,
  fetchImpl: FetchLike = (u, i) => fetch(u, i),
  resolver: Resolver = defaultResolver,
): Promise<SafeResponse> {
  let current = rawUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const url = await assertSafePublicUrl(current, resolver);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetchImpl(url.toString(), {
        redirect: "manual",
        signal: ctrl.signal,
        headers: { "user-agent": "chadix-mcp-inspector/0.1", accept: "text/html,text/plain,*/*" },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        current = new URL(res.headers.get("location") as string, url).toString();
        await res.body?.cancel().catch(() => undefined);
        continue;
      }
      const body = await readCapped(res, MAX_BODY_BYTES);
      return { status: res.status, finalUrl: url.toString(), body };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new SsrfError(`Too many redirects (max ${MAX_REDIRECTS})`);
}
