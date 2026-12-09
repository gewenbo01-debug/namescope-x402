import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import { normalizeBrandSlug, runBrandScan } from "../src/scanner.js";
import { buildZipBuffer, verifyKitToken } from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function createMockFetch() {
  return async (url) => {
    const u = String(url);
    if (u.includes("cloudflare-dns.com")) {
      if (u.includes("takenbrand.com")) {
        return new Response(JSON.stringify({ Status: 0, Answer: [{ data: "ns1.example.com" }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ Status: 3, Answer: [] }), { status: 200 });
    }
    if (u.includes("rdap.verisign.com") || u.includes("rdap.org")) {
      if (u.includes("takenbrand.com")) {
        return new Response(
          JSON.stringify({
            entities: [{ roles: ["registrar"], vcardArray: ["vcard", [["fn", {}, "text", "Namecheap"]]] }],
            events: [{ eventAction: "expiration", eventDate: "2028-05-01T00:00:00Z" }],
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ errorCode: 404 }), { status: 404 });
    }
    if (u.includes("registry.npmjs.org/takenbrand")) {
      return new Response(JSON.stringify({ name: "takenbrand" }), { status: 200 });
    }
    return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
  };
}

async function testScanner() {
  assert.equal(normalizeBrandSlug("https://MyBrand.com"), "mybrand");
  assert.throws(() => normalizeBrandSlug("!"), /Invalid brand slug/);

  const clean = await runBrandScan("freshlaunch", { fetchImpl: createMockFetch(), includeVariants: true });
  assert.equal(clean.slug, "freshlaunch");
  assert.equal(clean.score, 100);
  assert.equal(clean.grade, "A");
  assert.equal(clean.verdict, "LAUNCH_CLEAR");
  assert.equal(clean.variants.length, 4);

  const taken = await runBrandScan("takenbrand", { fetchImpl: createMockFetch() });
  assert.ok(taken.score < 100);
  assert.equal(taken.domains.find((d) => d.domain === "takenbrand.com").registrar, "Namecheap");
  assert.equal(taken.surfaces.find((s) => s.surface === "npm").status, "TAKEN");
  console.log("PASS testScanner");
}

async function testZipAndTxVerifier() {
  const zip = buildZipBuffer();
  assert.equal(zip.subarray(0, 2).toString("utf8"), "PK");
  assert.ok(zip.length > 1500);

  const mockReceipt = {
    status: "0x1",
    logs: [
      {
        address: EVM_PAYMENT_CHAINS.arbitrum.tokens.USDT.address,
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x" + "0".repeat(24) + "1111111111111111111111111111111111111111",
          "0x" + "0".repeat(24) + PAY_TO_ADDRESS.slice(2).toLowerCase(),
        ],
        data: "0x" + (19_000_000n).toString(16).padStart(64, "0"),
      },
    ],
  };

  let issuedToken = "";
  const srv = http.createServer((req, res) =>
    routeRequest(req, res, {
      fetchImpl: createMockFetch(),
      rpcGetReceipt: async () => mockReceipt,
    })
  );
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const port = srv.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    // Home & HEAD
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const homeHtml = await home.text();
    assert.ok(homeHtml.includes("dashboard.psyverse.fun/tracker.js"));
    assert.ok(homeHtml.includes("NameScope x402"));

    const headHome = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(headHome.status, 200);

    // Discovery & SEO
    for (const p of [
      "/api/health",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/llms.txt",
      "/sitemap.xml",
      "/robots.txt",
      "/icon.svg",
      "/api/kit-manifest",
      "/guides/check-ai-domain-availability-rdap",
      "/report?name=freshlaunch",
      "/badge.svg?name=freshlaunch",
      "/api/check?name=freshlaunch",
    ]) {
      const resp = await fetch(`${base}${p}`);
      assert.equal(resp.status, 200, `Expected 200 on ${p}`);
    }

    // 402-first check
    const r402 = await fetch(`${base}/api/deep-check?name=freshlaunch`);
    assert.equal(r402.status, 402);
    assert.ok(r402.headers.get("payment-required"));
    const body402 = await r402.json();
    assert.equal(body402.x402Version, 2);
    assert.equal(body402.accepts[0].amount, "10000");

    // 5-chain USDT verify + download ZIP
    const vRes = await fetch(`${base}/api/verify-tx`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chain: "arbitrum", txHash: "0x" + "a".repeat(64) }),
    });
    assert.equal(vRes.status, 200);
    const vData = await vRes.json();
    assert.equal(vData.ok, true);
    assert.equal(vData.tokenSymbol, "USDT");
    issuedToken = vData.token;
    assert.equal(verifyKitToken(issuedToken).valid, true);

    const dl = await fetch(`${base}/api/download-kit?token=${encodeURIComponent(issuedToken)}`);
    assert.equal(dl.status, 200);
    const dlBuf = Buffer.from(await dl.arrayBuffer());
    assert.equal(dlBuf.subarray(0, 2).toString("utf8"), "PK");

    // MCP HTTP
    const mcpRes = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(mcpRes.status, 200);
    const mcpJson = await mcpRes.json();
    assert.equal(mcpJson.result.tools.length, 3);
    assert.equal(mcpJson.result.tools[0].annotations.readOnlyHint, true);
  } finally {
    srv.close();
  }
  console.log("PASS testZipAndTxVerifier + HTTP routes");
}

async function testStdioCli() {
  const out = await new Promise((resolve, reject) => {
    const child = spawn("node", [path.join(ROOT, "bin/cli.mjs"), "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
    let buf = "";
    child.stdout.on("data", (d) => {
      buf += d.toString();
      if (buf.includes('"suggest_clean_variants"')) {
        child.kill();
        resolve(buf);
      }
    });
    child.on("error", reject);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) + "\n");
    setTimeout(() => {
      child.kill();
      reject(new Error("stdio timeout"));
    }, 5000);
  });
  assert.ok(out.includes("check_brand_availability"));
  console.log("PASS testStdioCli");
}

await testScanner();
await testZipAndTxVerifier();
await testStdioCli();
console.log("ALL_TESTS_PASSED");
