/**
 * Machine-readable discovery documents for NameScope x402.
 */

import { BRAND_GUIDES, PAY_TO_ADDRESS, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";

export function buildX402Discovery(baseUrl) {
  return {
    version: 2,
    service: SERVICE_ID,
    name: SERVICE_NAME,
    network: "eip155:8453",
    payTo: PAY_TO_ADDRESS,
    resources: [`${baseUrl}/api/deep-check`],
    endpoints: [
      {
        path: "/api/deep-check",
        method: "GET",
        priceUsd: "0.01",
        amountAtomic: PRICING.deepAuditAtomic,
        description:
          "Deep brand clearance audit across 8 TLDs (RDAP + DoH), npm, PyPI, crates.io, GitHub, Bluesky, HuggingFace, plus clean variant availability ($0.01 Base USDC).",
      },
    ],
    freeEndpoints: ["/api/health", "/api/check", "/api/kit-manifest", "/mcp"],
  };
}

export function buildOpenApiSpec(baseUrl) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Deterministic startup brand, RDAP multi-TLD domain (.com/.ai/.io/.dev/.app/.fun/.xyz/.co), npm/PyPI/crates.io/GitHub/Bluesky/HuggingFace collision radar.",
      "x-guidance":
        "Use FREE GET /api/check?name=... for instant 14-surface brand collision scoring. Use PAID GET /api/deep-check?name=... ($0.01 Base USDC via x402) for RDAP registrar/expiry metadata and live clean-variant checks.",
      contact: {
        name: "GeWenbo (gewenbo.eth)",
        url: "https://psyverse.fun/payment",
      },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { operationId: "healthCheck", summary: "Service health", security: [], responses: { 200: { description: "OK" } } },
      },
      "/api/check": {
        get: {
          operationId: "checkBrandAvailability",
          summary: "Free 14-surface domain, package registry & handle collision check",
          security: [],
          parameters: [{ name: "name", in: "query", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Brand clearance scorecard" } },
        },
      },
      "/api/deep-check": {
        get: {
          operationId: "deepBrandAudit",
          summary: "Deep RDAP brand clearance + clean variant availability audit ($0.01 Base USDC via x402)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.01", currency: "USD" },
          },
          parameters: [{ name: "name", in: "query", required: true, schema: { type: "string" } }],
          responses: {
            200: { description: "Deep brand clearance & variant report" },
            402: { description: "x402 Payment Required" },
          },
        },
      },
      "/api/verify-tx": {
        post: {
          operationId: "verifyKitOrder",
          summary: "Verify 5-chain USDC/USDT txHash ($19+) and issue ZIP download token",
          security: [],
          responses: { 200: { description: "Kit token issued" } },
        },
      },
    },
  };
}

export function buildMcpDiscovery(baseUrl) {
  return {
    mcpVersion: "2024-11-05",
    name: SERVICE_NAME,
    serverId: SERVICE_ID,
    version: SERVICE_VERSION,
    transport: "streamable-http",
    endpoint: `${baseUrl}/mcp`,
    openapi: `${baseUrl}/openapi.json`,
    x402: `${baseUrl}/.well-known/x402.json`,
    tools: ["check_brand_availability", "suggest_clean_variants", "deep_brand_audit"],
  };
}

export function buildLlmsTxt(baseUrl) {
  return [
    `# ${SERVICE_NAME}`,
    "",
    "> Verify .com/.ai/.io/.dev/.fun domain RDAP status plus npm, PyPI, crates.io, GitHub, Bluesky, and HuggingFace handle collisions in 1 second.",
    "",
    "## Free Endpoints",
    `- Web Scanner UI: ${baseUrl}/`,
    `- Shareable Brand Report: ${baseUrl}/report?name=namescope-demo`,
    `- Embeddable Clearance Badge (SVG): ${baseUrl}/badge.svg?name=namescope-demo`,
    `- Live Brand Check API: ${baseUrl}/api/check?name=namescope-demo`,
    `- Remote MCP (Streamable HTTP): ${baseUrl}/mcp`,
    `- MCP Discovery: ${baseUrl}/.well-known/mcp.json`,
    `- OpenAPI Spec: ${baseUrl}/openapi.json`,
    "",
    "## Paid Endpoints (x402 Base USDC)",
    `- Deep Brand Clearance + Variant Audit ($0.01 USDC): ${baseUrl}/api/deep-check?name=namescope-demo`,
    "",
    "## NameScope Launch Kit ($19 USDC/USDT on 5 chains or PayPal)",
    `- Bundle Manifest: ${baseUrl}/api/kit-manifest`,
    `- On-Chain Verify: POST ${baseUrl}/api/verify-tx`,
    `- Sovereign Payment Portal: https://psyverse.fun/payment`,
    "",
    "## Brand & RDAP Guides",
    ...BRAND_GUIDES.map((g) => `- ${g.title}: ${baseUrl}/guides/${g.slug}`),
    "",
  ].join("\n");
}

export function buildSitemapXml(baseUrl) {
  const urls = [`${baseUrl}/`, `${baseUrl}/report`, ...BRAND_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`)];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`),
    "</urlset>",
  ].join("\n");
}

export function buildRobotsTxt(baseUrl) {
  return [
    "User-agent: *",
    "Allow: /",
    "User-agent: GPTBot",
    "Allow: /",
    "User-agent: ClaudeBot",
    "Allow: /",
    "User-agent: PerplexityBot",
    "Allow: /",
    `Sitemap: ${baseUrl}/sitemap.xml`,
    "",
  ].join("\n");
}
