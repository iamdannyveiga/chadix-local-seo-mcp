#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";
import { DEFAULT_ENDPOINT } from "./tools.js";
import { DEFAULT_ISSUER, login, readTokenFile, whoami } from "./cloud-oauth.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const version: string = JSON.parse(readFileSync(path.join(here, "..", "package.json"), "utf8")).version;

const HELP = `chadix-mcp ${version}
Local SEO & AI visibility MCP server by Chadix (https://chadix.ai)

Usage:
  npx -y github:iamdannyveiga/chadix-local-seo-mcp [options]

Commands (optional, Chadix Cloud OAuth proxy; the local server needs no login):
  login [--issuer <url>]  Sign in via browser (PKCE), saves ~/.config/chadix-mcp/token.json
  whoami                  Show cloud proxy status (token is never printed in full)

Options:
  --key <chk_free_...>   Chadix Cloud key (or env CHADIX_MCP_KEY) to enable the cloud bridge
  --endpoint <url>       Chadix Cloud MCP endpoint (default ${DEFAULT_ENDPOINT})
  -v, --version          Print version
  -h, --help             Print this help

With no options, starts an MCP server on stdio.
Free keys: https://mcp.chadix.ai
`;

async function subcommand(cmd: string, rest: string[]): Promise<void> {
  try {
    if (cmd === "login") {
      let issuer = DEFAULT_ISSUER;
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === "--issuer") issuer = rest[++i] ?? issuer;
        else if (rest[i].startsWith("--issuer=")) issuer = rest[i].slice(9);
        else throw new Error(`Unknown option: ${rest[i]}`);
      }
      await login({ issuer, print: (s) => process.stdout.write(s) });
      process.stdout.write("Logged in. Token saved.\n");
    } else {
      const i = rest.indexOf("--issuer");
      process.stdout.write((await whoami({ issuer: i >= 0 ? rest[i + 1] : undefined })) + "\n");
    }
    process.exit(0);
  } catch (e) {
    process.stderr.write(`chadix-mcp ${cmd} failed: ${(e as Error).message}\n`);
    process.exit(1);
  }
}

function main(): void {
  const argv = process.argv.slice(2);
  if (argv[0] === "login" || argv[0] === "whoami") {
    void subcommand(argv[0], argv.slice(1));
    return;
  }
  let key = process.env.CHADIX_MCP_KEY || process.env.CHADIX_CLOUD_TOKEN || readTokenFile()?.access_token || undefined;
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
