import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  CLOUD_URL, DEFAULT_ENDPOINT, PLAYBOOK, auditChecklist, callCloud, inspectTool, marketSnapshot,
} from "./tools.js";

export interface ServerOptions {
  key?: string;
  endpoint?: string;
  version?: string;
}

const text = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v, null, 2) }] });

export function createServer(opts: ServerOptions = {}): McpServer {
  const server = new McpServer({ name: "chadix-local-seo", version: opts.version ?? "0.1.0" });

  server.registerTool(
    "audit_local_seo_checklist",
    {
      title: "Local SEO checklist",
      description: "10-step 2027 Google Maps + AI Visibility SOP for a local service business.",
      inputSchema: { business_type: z.string().optional().describe("e.g. plumber, roofer, law firm") },
      annotations: { readOnlyHint: true },
    },
    async ({ business_type }) => text(auditChecklist(business_type)),
  );

  server.registerTool(
    "check_ai_visibility_playbook",
    {
      title: "AI visibility playbook",
      description: "110-market ChatGPT local benchmark plus a schema, llms.txt and AI crawler checklist.",
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => text(PLAYBOOK),
  );

  server.registerTool(
    "inspect_site_ai_readiness",
    {
      title: "Inspect site AI readiness",
      description: "SSRF-safe check of a public website: AI crawler rules, llms.txt, LocalBusiness and FAQPage schema. Returns a 0-100 score and fixes.",
      inputSchema: { url: z.string().describe("Public http(s) URL of the website") },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ url }) => {
      try {
        return text(await inspectTool(url));
      } catch (e) {
        return { isError: true, content: [{ type: "text" as const, text: `Cannot inspect: ${(e as Error).message}` }] };
      }
    },
  );

  server.registerTool(
    "market_snapshot",
    {
      title: "Market snapshot",
      description: "Bundled snapshot of a 28,538-listing Google Maps scan across 263 US towns (19 non-medical local service markets).",
      inputSchema: {
        niche: z.string().optional(),
        town: z.string().optional(),
        state: z.string().optional().describe("Two-letter state code"),
      },
      annotations: { readOnlyHint: true },
    },
    async (args) => text(marketSnapshot(args)),
  );

  const freeMapTeardownSchema = {
    business_name: z.string().trim().min(1).max(120).describe("Business name"),
    city: z.string().trim().min(1).max(80).describe("City name"),
    state: z.string().trim().length(2).describe("Two-letter US state code"),
    keyword: z.string().trim().max(120).optional().describe("Optional primary search keyword"),
  };

  const key = opts.key;
  if (key) {
    const endpoint = opts.endpoint ?? DEFAULT_ENDPOINT;
    server.registerTool(
      "free_map_grid_teardown",
      {
        title: "Free map grid teardown (Chadix Cloud)",
        description: "Proxies to Chadix Cloud for a free Google Maps grid teardown of a local business.",
        inputSchema: freeMapTeardownSchema,
        annotations: { readOnlyHint: false, openWorldHint: true },
      },
      async (args) => {
        try {
          return (await callCloud(endpoint, key, "free_map_grid_teardown", args)) as never;
        } catch (e) {
          return { isError: true, content: [{ type: "text" as const, text: (e as Error).message }] };
        }
      },
    );
  } else {
    server.registerTool(
      "free_map_grid_teardown",
      {
        title: "Free map grid teardown (needs key)",
        description: `Chadix Cloud grid teardown. Get a free key at ${CLOUD_URL} and run with --key chk_free_...`,
        inputSchema: freeMapTeardownSchema,
        annotations: { readOnlyHint: false, openWorldHint: true },
      },
      async () => text({ message: `No Chadix key configured. Get a free key at ${CLOUD_URL}, then run: npx -y github:iamdannyveiga/chadix-local-seo-mcp --key chk_free_... (or set CHADIX_MCP_KEY).` }),
    );
  }
  return server;
}
