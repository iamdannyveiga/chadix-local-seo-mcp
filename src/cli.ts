#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";
import { DEFAULT_ENDPOINT } from "./tools.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const version: string = JSON.parse(readFileSync(path.join(here, "..", "package.json"), "utf8")).version;

const HELP = `chadix-mcp ${version}
Local SEO & AI visibility MCP server by Chadix (https://chadix.ai)

Usage:
  npx -y github:iamdannyveiga/chadix-local-seo-mcp [options]

Options:
  --key <chk_free_...>   Chadix Cloud key (or env CHADIX_MCP_KEY) to enable the cloud bridge
  --endpoint <url>       Chadix Cloud MCP endpoint (default ${DEFAULT_ENDPOINT})
  -v, --version          Print version
  -h, --help             Print this help

With no options, starts an MCP server on stdio.
Free keys: https://mcp.chadix.ai
`;

function main(): void {
  const argv = process.argv.slice(2);
  let key = process.env.CHADIX_MCP_KEY || undefined;
  let endpoint = DEFAULT_ENDPOINT;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      process.stdout.write(HELP);
      process.exit(0);
    } else if (a === "--version" || a === "-v") {
      process.stdout.write(version + "\n");
      process.exit(0);
    } else if (a === "--key") key = argv[++i];
    else if (a.startsWith("--key=")) key = a.slice(6);
    else if (a === "--endpoint") endpoint = argv[++i] ?? endpoint;
    else if (a.startsWith("--endpoint=")) endpoint = a.slice(11);
    else {
      process.stderr.write(`Unknown option: ${a}\n\n${HELP}`);
      process.exit(2);
    }
  }
  const server = createServer({ key, endpoint, version });
  server.connect(new StdioServerTransport()).catch((e) => {
    process.stderr.write(`chadix-mcp failed to start: ${(e as Error).message}\n`);
    process.exit(1);
  });
}

main();
