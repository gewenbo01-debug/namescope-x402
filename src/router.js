/**
 * HTTP Router for NameScope x402 (Vercel Serverless + Node HTTP).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BRAND_GUIDES, CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_VERSION } from "./config.js";
import {
  buildLlmsTxt,
  buildMcpDiscovery,
  buildOpenApiSpec,
  buildRobotsTxt,
  buildSitemapXml,
  buildX402Discovery,
} from "./discovery.js";
import { handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import { normalizeBrandSlug, runBrandScan } from "./scanner.js";
import { buildZipBuffer, getKitManifest, verifyKitToken, verifyOnChainStablecoinOrder } from "./txVerifier.js";
import { buildPaymentRequiredBody, encodeBase64Json, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICON_PATH = path.resolve(__dirname, "../public/icon.svg");
const OG_IMAGE_PATH = path.resolve(__dirname, "../public/og.png");

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (String(host).startsWith("127.0.0.1") || String(host).startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Mcp-Session-Id",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function send(res, status, contentType, body, extraHeaders = {}, isHead = false) {
  res.writeHead(status, corsHeaders({ "Content-Type": contentType, ...extraHeaders }));
  res.end(isHead ? undefined : body);
}

function sendJson(res, status, data, extraHeaders = {}, isHead = false) {
  send(res, status, "application/json; charset=utf-8", JSON.stringify(data, null, 2), extraHeaders, isHead);
}

function sendHtml(res, status, html, isHead = false) {
  send(res, status, "text/html; charset=utf-8", html, {}, isHead);
}

function sendText(res, status, text, contentType = "text/plain; charset=utf-8", isHead = false) {
  send(res, status, contentType, text, {}, isHead);
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export async function routeRequest(req, res, deps = {}) {
  const rawMethod = (req.method || "GET").toUpperCase();
  const isHead = rawMethod === "HEAD";
  const method = isHead ? "GET" : rawMethod;

  if (rawMethod === "OPTIONS") {
    return send(res, 204, "text/plain; charset=utf-8", "");
  }

  const baseUrl = getBaseUrl(req);
  const urlObj = new URL(req.url || "/", baseUrl);
  const pathname = urlObj.pathname;
  const query = Object.fromEntries(urlObj.searchParams.entries());
  const fetchImpl = deps.fetchImpl || fetch;

  if (pathname === "/icon.svg" && method === "GET") {
    return sendText(res, 200, fs.readFileSync(ICON_PATH, "utf8"), "image/svg+xml; charset=utf-8", isHead);
  }

  if (pathname === "/og.png" && method === "GET" && fs.existsSync(OG_IMAGE_PATH)) {
    return send(res, 200, "image/png", fs.readFileSync(OG_IMAGE_PATH), {}, isHead);
  }

  if (pathname === "/api/health" && method === "GET") {
    return sendJson(res, 200, { ok: true, service: SERVICE_ID, version: SERVICE_VERSION }, {}, isHead);
  }

  if ((pathname === "/.well-known/x402.json" || pathname === "/.well-known/x402") && method === "GET") {
    return sendJson(res, 200, buildX402Discovery(baseUrl), {}, isHead);
  }

  if (pathname === "/.well-known/mcp.json" && method === "GET") {
    return sendJson(res, 200, buildMcpDiscovery(baseUrl), {}, isHead);
  }

  if (pathname === "/openapi.json" && method === "GET") {
    return sendJson(res, 200, buildOpenApiSpec(baseUrl), {}, isHead);
  }

  if (pathname === "/llms.txt" && method === "GET") {
    return sendText(res, 200, buildLlmsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }

  if (pathname === "/robots.txt" && method === "GET") {
    return sendText(res, 200, buildRobotsTxt(baseUrl), "text/plain; charset=utf-8", isHead);
  }

  if (pathname === "/sitemap.xml" && method === "GET") {
    return sendText(res, 200, buildSitemapXml(baseUrl), "application/xml; charset=utf-8", isHead);
  }

  if (pathname === "/" && method === "GET") {
    return sendHtml(res, 200, renderHomePage(baseUrl), isHead);
  }

  if (pathname.startsWith("/guides/") && method === "GET") {
    const slug = pathname.replace("/guides/", "").replace(/\/$/, "");
    const guide = BRAND_GUIDES.find((g) => g.slug === slug);
    if (!guide) return sendJson(res, 404, { error: "Guide not found" }, {}, isHead);
    return sendHtml(res, 200, renderGuidePage(guide, baseUrl), isHead);
  }

  if (pathname === "/report" && method === "GET") {
    const targetName = query.name || "namescope-demo";
    try {
      const report = await runBrandScan(targetName, { fetchImpl, includeVariants: false });
      return sendHtml(res, 200, renderReportPage(report, baseUrl), isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/badge.svg" && method === "GET") {
    const targetName = query.name || "namescope-demo";
    try {
      const report = await runBrandScan(targetName, { fetchImpl, includeVariants: false });
      return sendText(res, 200, renderBadgeSvg(report), "image/svg+xml; charset=utf-8", isHead);
    } catch {
      return sendText(
        res,
        200,
        renderBadgeSvg({ slug: "invalid", score: 0, grade: "D" }),
        "image/svg+xml; charset=utf-8",
        isHead
      );
    }
  }

  if (pathname === "/api/kit-manifest" && method === "GET") {
    return sendJson(res, 200, getKitManifest(), {}, isHead);
  }

  if (pathname === "/api/check" && method === "GET") {
    if (!query.name) return sendJson(res, 400, { error: "Missing ?name= query parameter" }, {}, isHead);
    try {
      const report = await runBrandScan(query.name, { fetchImpl, includeVariants: false });
      return sendJson(res, 200, report, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/deep-check" && (method === "GET" || rawMethod === "POST")) {
    const resourceUrl = `${baseUrl}/api/deep-check`;
    const description = "Deep RDAP brand clearance + clean variant availability audit ($0.01 Base USDC)";
    let paymentPayload = null;
    try {
      paymentPayload = extractPaymentHeader(req.headers);
    } catch (err) {
      return sendJson(res, 400, { error: `Invalid payment header: ${err.message}` }, {}, isHead);
    }

    if (!paymentPayload) {
      const reqBody = buildPaymentRequiredBody({
        amountAtomic: PRICING.deepAuditAtomic,
        resourceUrl,
        description,
      });
      return sendJson(res, 402, reqBody, { "PAYMENT-REQUIRED": encodeBase64Json(reqBody) }, isHead);
    }

    const bodyParams = rawMethod === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
    const params = { ...query, ...bodyParams };

    const settled = await verifyAndSettleX402({
      paymentPayload,
      amountAtomic: PRICING.deepAuditAtomic,
      resourceUrl,
      description,
      preVerifyFn: async () => {
        if (!params.name) throw new Error("Missing required parameter: name");
        normalizeBrandSlug(params.name);
      },
    });
    if (!settled.ok) {
      return sendJson(res, settled.status, { error: settled.reason }, {}, isHead);
    }

    try {
      const report = await runBrandScan(params.name, { fetchImpl, includeVariants: true });
      const receipt = encodeBase64Json({
        settled: true,
        payer: settled.payer,
        tx: settled.settlement?.transaction || null,
      });
      return sendJson(
        res,
        200,
        { ...report, paidBy: settled.payer, settlement: settled.settlement },
        { "PAYMENT-RESPONSE": receipt, "X-PAYMENT-RESPONSE": receipt },
        isHead
      );
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/verify-tx" && rawMethod === "POST") {
    try {
      const body = await readJsonBody(req);
      const result = await verifyOnChainStablecoinOrder({
        chain: body.chain || "base",
        txHash: body.txHash,
        rpcGetReceipt: deps.rpcGetReceipt,
      });
      return sendJson(res, result.status || 200, result, {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { error: err.message }, {}, isHead);
    }
  }

  if (pathname === "/api/download-kit" && method === "GET") {
    const check = verifyKitToken(query.token || "");
    if (!check.valid) {
      return sendJson(res, 403, { error: `Invalid or missing kit token: ${check.reason}` }, {}, isHead);
    }
    const zip = buildZipBuffer();
    return send(
      res,
      200,
      "application/zip",
      zip,
      { "Content-Disposition": 'attachment; filename="namescope-launch-kit-v1.0.zip"' },
      isHead
    );
  }

  if (pathname === "/mcp" && rawMethod === "POST") {
    try {
      const body = await readJsonBody(req);
      const out = await handleMcpRequest({ body, headers: req.headers, baseUrl });
      return sendJson(res, out.status, out.body, out.extraHeaders || {}, isHead);
    } catch (err) {
      return sendJson(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }, {}, isHead);
    }
  }

  return sendJson(res, 404, { error: "Not found", path: pathname }, {}, isHead);
}
