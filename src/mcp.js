/**
 * Streamable HTTP & stdio MCP Server for NameScope x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import { buildVariantCandidates, normalizeBrandSlug, runBrandScan } from "./scanner.js";
import { buildPaymentRequiredBody, encodeBase64Json, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "check_brand_availability",
    description:
      "Check domain availability via live RDAP + DNS-over-HTTPS across 8 TLDs (.com, .ai, .io, .dev, .app, .fun, .xyz, .co) and collisions across npm, PyPI, crates.io, GitHub, Bluesky, and HuggingFace.",
    annotations: {
      title: "14-Surface Brand & RDAP Availability Check",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", minLength: 2, maxLength: 60, description: "Brand, startup, or package slug (e.g. namescope)" },
      },
      required: ["name"],
    },
  },
  {
    name: "suggest_clean_variants",
    description:
      "Generate deterministic conflict-free naming variants (get-*, *-hq, *-labs, *-kit) for any startup or package slug.",
    annotations: {
      title: "Clean Startup Naming Variant Generator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", minLength: 2, maxLength: 60, description: "Base startup or package slug" },
      },
      required: ["name"],
    },
  },
  {
    name: "deep_brand_audit",
    description:
      "Deep brand clearance audit ($0.01 Base USDC via x402): full 8-TLD RDAP registrar/expiry inspection, 6 registry/handle checks, and live .com/.dev/npm verification on top clean variants.",
    annotations: {
      title: "Deep Brand Clearance & Variant Audit (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", minLength: 2, maxLength: 60, description: "Brand slug to deep-audit" },
      },
      required: ["name"],
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message, data = undefined) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: "2.0", id: id ?? null, error };
}

export async function handleMcpRequest({ body, headers = {}, baseUrl }) {
  if (!body || typeof body !== "object") {
    return { status: 400, body: jsonRpcError(null, -32600, "Invalid JSON-RPC request") };
  }

  const { id, method, params = {} } = body;

  if (method === "initialize") {
    return {
      status: 200,
      body: jsonRpcResult(id, {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      }),
    };
  }

  if (method === "notifications/initialized" || method === "ping") {
    return { status: 200, body: jsonRpcResult(id, {}) };
  }

  if (method === "tools/list") {
    return { status: 200, body: jsonRpcResult(id, { tools: TOOL_LIST }) };
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    if (toolName === "check_brand_availability") {
      try {
        const report = await runBrandScan(args.name, { includeVariants: false });
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
            structuredContent: report,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err.message }] }),
        };
      }
    }

    if (toolName === "suggest_clean_variants") {
      try {
        const slug = normalizeBrandSlug(args.name);
        const variants = buildVariantCandidates(slug);
        const out = { slug, variants };
        return {
          status: 200,
          body: jsonRpcResult(id, {
            content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
            structuredContent: out,
          }),
        };
      } catch (err) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err.message }] }),
        };
      }
    }

    if (toolName === "deep_brand_audit") {
      const resourceUrl = `${baseUrl}/api/deep-check`;
      const paymentPayload = extractPaymentHeader(headers, params._meta);
      if (!paymentPayload) {
        const challenge = buildPaymentRequiredBody({
          amountAtomic: PRICING.deepAuditAtomic,
          resourceUrl,
          description: "Deep RDAP brand clearance + variant check ($0.01 Base USDC)",
        });
        return {
          status: 402,
          body: jsonRpcError(id, -32001, "Payment Required ($0.01 Base USDC via x402)", challenge),
          extraHeaders: { "PAYMENT-REQUIRED": encodeBase64Json(challenge) },
        };
      }

      const settled = await verifyAndSettleX402({
        paymentPayload,
        amountAtomic: PRICING.deepAuditAtomic,
        resourceUrl,
        description: "Deep RDAP brand clearance + variant check ($0.01 Base USDC)",
        preVerifyFn: async () => {
          normalizeBrandSlug(args.name);
        },
      });
      if (!settled.ok) {
        return {
          status: 200,
          body: jsonRpcResult(id, { isError: true, content: [{ type: "text", text: settled.reason }] }),
        };
      }

      const report = await runBrandScan(args.name, { includeVariants: true });
      return {
        status: 200,
        body: jsonRpcResult(id, {
          content: [{ type: "text", text: JSON.stringify({ ...report, settlement: settled.settlement }, null, 2) }],
          structuredContent: { ...report, settlement: settled.settlement },
        }),
      };
    }

    return { status: 404, body: jsonRpcError(id, -32601, `Unknown tool: ${toolName}`) };
  }

  return { status: 404, body: jsonRpcError(id, -32601, `Unsupported MCP method: ${method}`) };
}
