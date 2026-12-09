/**
 * x402 Payment Required (v2 + v1) verification and settlement via PayAI Facilitator on Base Mainnet.
 */

import { BASE_USDC_ADDRESS, FACILITATOR_URL, PAYMENT_PORTAL, PAY_TO_ADDRESS } from "./config.js";

export function buildPaymentRequirements({ amountAtomic, resourceUrl, description }) {
  return {
    scheme: "exact",
    network: "eip155:8453",
    amount: String(amountAtomic),
    asset: BASE_USDC_ADDRESS,
    payTo: PAY_TO_ADDRESS,
    maxTimeoutSeconds: 120,
    extra: {
      name: "USD Coin",
      version: "2",
      resource: resourceUrl,
      description,
    },
  };
}

export function buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta = null }) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const priceUsd = (Number(amountAtomic) / 1e6).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const queryParams = bazaarMeta?.queryParams || { name: "namescope" };
  const outputExample = bazaarMeta?.outputExample || {
    slug: "namescope",
    score: 78,
    grade: "B",
    verdict: "LAUNCH_CLEAR",
    squattingRisk: "LOW",
  };

  return {
    x402Version: 2,
    error: "Payment Required",
    message: `This endpoint requires $${priceUsd} USDC on Base (eip155:8453) via x402.`,
    resource: {
      url: resourceUrl,
      description,
      mimeType: "application/json",
    },
    accepts: [requirements],
    extensions: {
      bazaar: {
        name: "NameScope x402",
        discoverable: true,
        category: "developer-tools",
        tags: ["rdap", "domain-availability", "npm", "pypi", "github", "brand-check", "x402", "base-usdc"],
        info: {
          input: {
            type: "http",
            method: "GET",
            queryParams,
            headers: {
              "PAYMENT-SIGNATURE": "x402 EIP-3009 USDC payment signature (Base mainnet)",
            },
          },
          output: {
            type: "json",
            example: outputExample,
          },
        },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: {
                method: { type: "string", const: "GET" },
                queryParams: bazaarMeta?.querySchema || {
                  type: "object",
                  properties: {
                    name: { type: "string", description: "Brand, domain, or package slug (e.g. namescope)" },
                  },
                  required: ["name"],
                },
              },
              required: ["method", "queryParams"],
            },
            output: {
              type: "object",
              properties: {
                type: { type: "string", const: "json" },
                example: { type: "object" },
              },
            },
          },
        },
      },
    },
    human_fallback: {
      payment_portal: PAYMENT_PORTAL,
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      note: "For the $19 NameScope Launch Kit ZIP, verify txHash on-chain or visit psyverse.fun/payment.",
    },
  };
}

export function encodeBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function extractPaymentHeader(headers, meta = null) {
  const rawV2 = headers["payment-signature"] || headers["PAYMENT-SIGNATURE"];
  const rawV1 = headers["x-payment"] || headers["X-PAYMENT"];
  const metaPay = meta?.["x402/payment"];
  const raw = rawV2 || rawV1 || (typeof metaPay === "string" ? metaPay : null);
  if (metaPay && typeof metaPay === "object") return metaPay;
  if (!raw || typeof raw !== "string") return null;

  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) return JSON.parse(trimmed);
  return JSON.parse(Buffer.from(trimmed, "base64").toString("utf8"));
}

export async function verifyAndSettleX402({
  paymentPayload,
  amountAtomic,
  resourceUrl,
  description,
  preVerifyFn = null,
}) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const version = Number(paymentPayload?.x402Version || 2);
  const normalizedPayload =
    version === 2 && !paymentPayload?.accepted
      ? { ...paymentPayload, accepted: requirements }
      : paymentPayload;

  const facilitatorBody = {
    x402Version: version,
    paymentPayload: normalizedPayload,
    paymentRequirements:
      version === 1
        ? {
            scheme: "exact",
            network: "base",
            maxAmountRequired: String(amountAtomic),
            resource: resourceUrl,
            description,
            mimeType: "application/json",
            payTo: PAY_TO_ADDRESS,
            maxTimeoutSeconds: 120,
            asset: BASE_USDC_ADDRESS,
            extra: { name: "USD Coin", version: "2" },
          }
        : requirements,
  };

  let verifyJson;
  try {
    const verifyRes = await fetch(`${FACILITATOR_URL}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "NameScope-x402/1.0" },
      body: JSON.stringify(facilitatorBody),
    });
    verifyJson = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !verifyJson?.isValid) {
      return {
        ok: false,
        status: 402,
        reason: verifyJson?.invalidReason || verifyJson?.error || "Payment verification failed",
      };
    }
  } catch (err) {
    return {
      ok: false,
      status: 502,
      reason: `Facilitator verification unreachable: ${err.message}`,
    };
  }

  let preResult = null;
  if (typeof preVerifyFn === "function") {
    try {
      preResult = await preVerifyFn();
    } catch (err) {
      return {
        ok: false,
        status: 400,
        reason: `Request validation failed before settlement: ${err.message}`,
      };
    }
  }

  let settleJson = null;
  try {
    const settleRes = await fetch(`${FACILITATOR_URL}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "NameScope-x402/1.0" },
      body: JSON.stringify(facilitatorBody),
    });
    settleJson = await settleRes.json().catch(() => ({}));
    if (!settleRes.ok || settleJson?.success === false) {
      return {
        ok: false,
        status: 402,
        reason: settleJson?.errorReason || settleJson?.error || "Settlement failed",
      };
    }
  } catch (err) {
    return {
      ok: false,
      status: 502,
      reason: `Facilitator settlement unreachable: ${err.message}`,
    };
  }

  return {
    ok: true,
    payer: verifyJson?.payer || settleJson?.payer || null,
    settlement: settleJson,
    preResult,
  };
}
