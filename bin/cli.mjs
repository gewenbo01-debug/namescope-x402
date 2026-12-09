#!/usr/bin/env node
/**
 * Local stdio MCP server & zero-dependency CLI for NameScope x402.
 */
import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import { buildVariantCandidates, normalizeBrandSlug, runBrandScan } from "../src/scanner.js";

const DEFAULT_BASE_URL = "https://namescope.psyverse.fun";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let body;
    try {
      body = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n"
      );
      return;
    }
    if (body && typeof body.method === "string" && body.method.startsWith("notifications/") && body.id === undefined) {
      return;
    }
    const out = await handleMcpRequest({ body, headers: {}, baseUrl: DEFAULT_BASE_URL });
    if (body && body.id !== undefined) {
      process.stdout.write(JSON.stringify(out.body) + "\n");
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio") || (args.length === 0 && !process.stdin.isTTY)) {
    runStdioMcp();
    return;
  }

  if (args.includes("--check")) {
    const slug = args[args.indexOf("--check") + 1];
    if (!slug) {
      console.error("Usage: namescope-x402 --check <brand-slug>");
      process.exit(1);
    }
    const report = await runBrandScan(slug, { includeVariants: false });
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  if (args.includes("--variants")) {
    const raw = args[args.indexOf("--variants") + 1];
    if (!raw) {
      console.error("Usage: namescope-x402 --variants <brand-slug>");
      process.exit(1);
    }
    const slug = normalizeBrandSlug(raw);
    console.log(JSON.stringify({ slug, variants: buildVariantCandidates(slug) }, null, 2));
    return;
  }

  console.log(
    `NameScope x402 CLI\n` +
      `Usage:\n` +
      `  npx -y github:gewenbo01-debug/namescope-x402 --stdio\n` +
      `  npx -y github:gewenbo01-debug/namescope-x402 --check acme-kit\n` +
      `  npx -y github:gewenbo01-debug/namescope-x402 --variants acme-kit\n` +
      `Live Scanner: ${DEFAULT_BASE_URL}\n`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
