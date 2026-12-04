import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { inspectSiteAiReadiness } from "./inspector.js";
import type { FetchLike, Resolver } from "./ssrf.js";

export const CLOUD_URL = "https://mcp.chadix.ai";
export const DEFAULT_ENDPOINT = "https://mcp.chadix.ai/mcp";

export const CHECKLIST_STEPS = [
  { step: 1, title: "Claim and verify the Google Business Profile", action: "Verify ownership, set one primary category that matches the money service, and add secondary categories only where you really deliver." },
  { step: 2, title: "Lock NAP consistency", action: "Make business name, address and phone identical on the profile, website footer, and top directories." },
  { step: 3, title: "Define the service area honestly", action: "List the towns you actually serve. Match them to dedicated pages on the website." },
  { step: 4, title: "Fill every profile field", action: "Services with descriptions, hours, holiday hours, attributes, products, and a keyword-aware but natural business description." },
  { step: 5, title: "Photo and video cadence", action: "Upload real job photos weekly: team, vehicles, before/after. Geo-accurate, no stock images." },
  { step: 6, title: "Review velocity and replies", action: "Ask every happy customer, reply to every review within 48 hours, and mention the service and town naturally in replies." },
  { step: 7, title: "Website as the entity hub", action: "One page per service and per service town, LocalBusiness schema, clear phone, embedded map, and a fast mobile experience." },
  { step: 8, title: "AI crawler access", action: "Allow GPTBot, PerplexityBot, OAI-SearchBot and ClaudeBot in robots.txt and publish /llms.txt." },
  { step: 9, title: "Citations and third-party mentions", action: "Earn mentions on local chambers, associations, news and industry directories that AI models cite." },
  { step: 10, title: "Measure on a grid, not a single pin", action: "Track rankings across a grid of points around the business, plus AI answer mentions, monthly." },
];

export const PLAYBOOK = {
  benchmark: {
    description: "ChatGPT local recommendation benchmark across 110 local markets.",
    mapsTop3Overlap: "29%",
    nonTop3Picks: "79%",
    websiteLift: "2.5x",
    meaning: [
      "Only 29% of ChatGPT local picks overlapped with the Google Maps top 3.",
      "79% of the businesses ChatGPT picked were NOT in the Maps top 3, so a weak Maps rank does not rule out AI visibility.",
      "Businesses with a real website were picked about 2.5x more often than those with none.",
    ],
  },
  checklist: [
    "Publish LocalBusiness JSON-LD (or the closest subtype) on the homepage and every location page.",
    "Add FAQPage JSON-LD answering real customer questions.",
    "Publish /llms.txt as a short markdown summary of the business, services, service area and key URLs.",
    "Allow GPTBot, PerplexityBot, OAI-SearchBot and ClaudeBot in robots.txt.",
    "Keep NAP, services and hours identical across the website, Google Business Profile and directories.",
    "Run inspect_site_ai_readiness to score the site and get prioritized fixes.",
  ],
};

export interface MarketData {
  generated: string;
  source: string;
  listings: number;
  markets: Array<Record<string, unknown>>;
}

let cached: MarketData | null = null;
export function loadMarkets(): MarketData {
  if (!cached) {
    const here = path.dirname(fileURLToPath(import.meta.url));
    cached = JSON.parse(readFileSync(path.join(here, "..", "data", "markets.json"), "utf8")) as MarketData;
  }
  return cached;
}

export function marketSnapshot(filter: { niche?: string; town?: string; state?: string } = {}) {
  const d = loadMarkets();
  const norm = (s: unknown) => String(s ?? "").toLowerCase();
  const rows = d.markets.filter(
    (m) =>
      (!filter.niche || norm(m.niche).includes(norm(filter.niche))) &&
      (!filter.town || norm(m.town).includes(norm(filter.town))) &&
      (!filter.state || norm(m.state) === norm(filter.state)),
  );
  return {
    generated: d.generated,
    source: d.source,
    total_listings: d.listings,
    towns_scanned: 263,
    bundled_markets: d.markets.length,
    matched: rows.length,
    markets: rows,
    more: `Full 61-pin grid scans for any market: ${CLOUD_URL}`,
  };
}

export function auditChecklist(businessType?: string) {
  return {
    title: "2027 Google Maps + AI Visibility SOP (10 steps)",
    business_type: businessType ?? "any local service business",
    steps: CHECKLIST_STEPS,
  };
}

export async function callCloud(
  endpoint: string,
  key: string,
  toolName: string,
  args: Record<string, unknown>,
  fetchImpl: FetchLike = (u, i) => fetch(u, i),
): Promise<unknown> {
  const res = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: toolName, arguments: args } }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Chadix Cloud returned HTTP ${res.status}`);
  const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
  const json = JSON.parse(dataLine ? dataLine.slice(5).trim() : text);
  if (json.error) throw new Error(`Chadix Cloud error: ${json.error.message ?? "unknown"}`);
  return json.result;
}

export async function inspectTool(url: string, fetchImpl?: FetchLike, resolver?: Resolver) {
  return inspectSiteAiReadiness(url, fetchImpl, resolver);
}
