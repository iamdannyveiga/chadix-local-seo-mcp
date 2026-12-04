import { assertSafePublicUrl, safeFetch, type FetchLike, type Resolver, SsrfError } from "./ssrf.js";

export type CheckStatus = "pass" | "warn" | "fail";

export interface Check {
  id: string;
  status: CheckStatus;
  points: number;
  max: number;
  detail: string;
}

export interface ReadinessReport {
  url: string;
  score: number;
  checks: Check[];
  fixes: string[];
}

export const AI_BOTS = ["GPTBot", "PerplexityBot", "OAI-SearchBot", "ClaudeBot"] as const;

const BUSINESS_TYPES = new Set([
  "LocalBusiness", "HomeAndConstructionBusiness", "Plumber", "RoofingContractor", "Electrician",
  "HVACBusiness", "GeneralContractor", "LegalService", "Dentist", "AutoRepair", "Organization",
  "ProfessionalService", "Store", "Restaurant",
]);

/** Returns true if the bot is allowed to crawl "/" under the given robots.txt. */
export function botAllowed(robots: string, bot: string): boolean {
  const groups: Array<{ agents: string[]; rules: Array<[string, string]> }> = [];
  let cur: { agents: string[]; rules: Array<[string, string]> } | null = null;
  let lastWasAgent = false;
  for (const line of robots.split(/\r?\n/)) {
    const clean = line.replace(/#.*/, "").trim();
    const m = clean.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = m[1].toLowerCase();
    const v = m[2].trim();
    if (k === "user-agent") {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [] };
        groups.push(cur);
      }
      cur.agents.push(v.toLowerCase());
      lastWasAgent = true;
    } else if (cur && (k === "allow" || k === "disallow")) {
      cur.rules.push([k, v]);
      lastWasAgent = false;
    }
  }
  const b = bot.toLowerCase();
  const group = groups.find((g) => g.agents.includes(b)) ?? groups.find((g) => g.agents.includes("*"));
  if (!group) return true;
  let allowed = true;
  let bestLen = -1;
  for (const [kind, path] of group.rules) {
    if (path === "") continue;
    const matches = path === "/" || path === "/*" || path === "/$";
    if (matches && path.length > bestLen) {
      bestLen = path.length;
      allowed = kind === "allow";
    }
  }
  return allowed;
}

function collectTypes(node: unknown, out: Set<string>): void {
  if (Array.isArray(node)) return node.forEach((n) => collectTypes(n, out));
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const t = o["@type"];
    if (typeof t === "string") out.add(t);
    else if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && out.add(x));
    Object.values(o).forEach((v) => collectTypes(v, out));
  }
}

export function extractJsonLdTypes(html: string): Set<string> {
  const types = new Set<string>();
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      collectTypes(JSON.parse(m[1]), types);
    } catch {
      /* ignore malformed block */
    }
  }
  return types;
}

export async function inspectSiteAiReadiness(
  url: string,
  fetchImpl?: FetchLike,
  resolver?: Resolver,
): Promise<ReadinessReport> {
  const base = await assertSafePublicUrl(url, resolver);
  const origin = base.origin;
  const get = async (path: string) => {
    try {
      return await safeFetch(origin + path, fetchImpl, resolver);
    } catch (e) {
      if (e instanceof SsrfError) return { status: 0, finalUrl: origin + path, body: "", error: e.message };
      return { status: 0, finalUrl: origin + path, body: "", error: "request failed" };
    }
  };
  const checks: Check[] = [];
  const fixes: string[] = [];

  // robots.txt: 40 points (10 per bot)
  const robots = await get("/robots.txt");
  const robotsOk = robots.status === 200;
  for (const bot of AI_BOTS) {
    const allowed = robotsOk ? botAllowed(robots.body, bot) : true;
    if (allowed) {
      checks.push({
        id: `robots:${bot}`,
        status: robotsOk ? "pass" : "warn",
        points: robotsOk ? 10 : 5,
        max: 10,
        detail: robotsOk ? `${bot} is allowed in robots.txt.` : `No robots.txt found (HTTP ${robots.status}); ${bot} is allowed by default.`,
      });
    } else {
      checks.push({ id: `robots:${bot}`, status: "fail", points: 0, max: 10, detail: `${bot} is blocked in robots.txt.` });
      fixes.push(`Remove the Disallow rule for ${bot} in robots.txt so AI search can read your site.`);
    }
  }
  if (!robotsOk) fixes.push("Add a robots.txt file that explicitly allows GPTBot, PerplexityBot, OAI-SearchBot and ClaudeBot.");

  // llms.txt: 15 points
  const llms = await get("/llms.txt");
  const llmsOk = llms.status === 200 && llms.body.trim().length > 0 && !/^\s*<(!doctype|html)/i.test(llms.body);
  checks.push({
    id: "llms.txt",
    status: llmsOk ? "pass" : "fail",
    points: llmsOk ? 15 : 0,
    max: 15,
    detail: llmsOk ? "llms.txt found with content." : `llms.txt missing or empty (HTTP ${llms.status}).`,
  });
  if (!llmsOk) fixes.push("Publish /llms.txt: a short markdown summary of who you are, where you work, your services and key pages.");

  // homepage schema: 45 points
  const home = await get(base.pathname + base.search || "/");
  const homeOk = home.status === 200;
  const types = homeOk ? extractJsonLdTypes(home.body) : new Set<string>();
  const hasBiz = [...types].some((t) => BUSINESS_TYPES.has(t));
  const hasFaq = types.has("FAQPage");
  checks.push({
    id: "schema:business",
    status: hasBiz ? "pass" : "fail",
    points: hasBiz ? 30 : 0,
    max: 30,
    detail: !homeOk
      ? `Homepage not readable (HTTP ${home.status}).`
      : hasBiz
        ? `Business JSON-LD found (${[...types].filter((t) => BUSINESS_TYPES.has(t)).join(", ")}).`
        : "No LocalBusiness-style JSON-LD found on the homepage.",
  });
  checks.push({
    id: "schema:faq",
    status: hasFaq ? "pass" : "fail",
    points: hasFaq ? 15 : 0,
    max: 15,
    detail: hasFaq ? "FAQPage JSON-LD found." : "No FAQPage JSON-LD found on the homepage.",
  });
  if (!hasBiz) fixes.push("Add LocalBusiness (or a specific subtype such as Plumber or RoofingContractor) JSON-LD with name, address, phone, hours and service area.");
  if (!hasFaq) fixes.push("Add a FAQPage JSON-LD block answering the 5 questions customers ask before they call.");

  const score = Math.min(100, checks.reduce((s, c) => s + c.points, 0));
  return { url: base.toString(), score, checks, fixes };
}
