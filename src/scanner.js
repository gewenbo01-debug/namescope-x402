/**
 * Deterministic Multi-Surface Startup Brand, RDAP Domain, Registry & Social Handle Scanner.
 * Uses only fixed, allowlisted public endpoints (Cloudflare DoH, official RDAP, npm, PyPI, crates.io, GitHub, Bluesky, HuggingFace).
 */

import { TARGET_TLDS } from "./config.js";

const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,36}[a-z0-9])?$/;

export function normalizeBrandSlug(input) {
  const raw = String(input || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^@/, "")
    .replace(/\.(com|ai|io|dev|app|fun|xyz|co|org|net)$/i, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!raw || raw.length < 2 || raw.length > 38 || !SLUG_REGEX.test(raw)) {
    throw new Error("Invalid brand slug: use 2-38 lowercase letters, digits, or hyphens.");
  }
  return raw;
}

async function fetchJsonWithTimeout(fetchImpl, url, headers = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: "GET",
      headers: {
        "User-Agent": "NameScope-x402/1.0 (+https://namescope.psyverse.fun)",
        Accept: "application/json, application/rdap+json",
        ...headers,
      },
      signal: controller.signal,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, ok: res.ok, json };
  } catch (err) {
    return { status: 0, ok: false, error: err.name === "AbortError" ? "timeout" : err.message, json: null };
  } finally {
    clearTimeout(timer);
  }
}

function getRdapUrl(domain, tld) {
  if (tld === "com" || tld === "net") {
    return `https://rdap.verisign.com/${tld}/v1/domain/${domain}`;
  }
  return `https://rdap.org/domain/${domain}`;
}

function parseRdapMeta(json) {
  if (!json || typeof json !== "object") return {};
  let registrar = null;
  if (Array.isArray(json.entities)) {
    for (const ent of json.entities) {
      if (Array.isArray(ent.roles) && ent.roles.includes("registrar")) {
        const vcard = ent.vcardArray?.[1];
        const fn = Array.isArray(vcard) ? vcard.find((row) => row[0] === "fn") : null;
        registrar = fn?.[3] || ent.handle || null;
        if (registrar) break;
      }
    }
  }
  let expiresAt = null;
  let createdAt = null;
  if (Array.isArray(json.events)) {
    for (const ev of json.events) {
      if (ev.eventAction === "expiration") expiresAt = ev.eventDate || null;
      if (ev.eventAction === "registration") createdAt = ev.eventDate || null;
    }
  }
  const nameservers = Array.isArray(json.nameservers)
    ? json.nameservers.map((ns) => ns.ldhName).filter(Boolean).slice(0, 4)
    : [];
  return {
    registrar,
    createdAt,
    expiresAt,
    nameservers,
    rdapStatus: Array.isArray(json.status) ? json.status.slice(0, 4) : [],
  };
}

export async function checkDomainAvailability(slug, tld, fetchImpl = fetch) {
  const domain = `${slug}.${tld}`;
  const dohUrl = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=NS`;
  const rdapUrl = getRdapUrl(domain, tld);

  const [doh, rdap] = await Promise.all([
    fetchJsonWithTimeout(fetchImpl, dohUrl, { Accept: "application/dns-json" }),
    fetchJsonWithTimeout(fetchImpl, rdapUrl, { Accept: "application/rdap+json, application/json" }),
  ]);

  const dnsAnswers = Array.isArray(doh.json?.Answer) ? doh.json.Answer.length : 0;
  const dnsNxdomain = doh.json?.Status === 3;
  const dnsResolved = doh.json?.Status === 0 && dnsAnswers > 0;

  let status = "UNKNOWN";
  if (rdap.status === 200) {
    status = "REGISTERED";
  } else if (rdap.status === 404) {
    status = dnsResolved ? "REGISTERED_DNS_ONLY" : "LIKELY_AVAILABLE";
  } else if (dnsResolved) {
    status = "REGISTERED";
  } else if (dnsNxdomain) {
    status = "NO_DNS_RECORD";
  }

  const meta = rdap.status === 200 ? parseRdapMeta(rdap.json) : {};
  return {
    domain,
    tld,
    status,
    available: status === "LIKELY_AVAILABLE",
    dnsStatus: doh.json?.Status ?? null,
    dnsRecords: dnsAnswers,
    rdapHttpStatus: rdap.status,
    ...meta,
  };
}

export async function checkRegistriesAndHandles(slug, fetchImpl = fetch) {
  const [npm, pypi, crates, github, bluesky, huggingface] = await Promise.all([
    fetchJsonWithTimeout(fetchImpl, `https://registry.npmjs.org/${encodeURIComponent(slug)}`),
    fetchJsonWithTimeout(fetchImpl, `https://pypi.org/pypi/${encodeURIComponent(slug)}/json`),
    fetchJsonWithTimeout(fetchImpl, `https://crates.io/api/v1/crates/${encodeURIComponent(slug)}`),
    fetchJsonWithTimeout(fetchImpl, `https://api.github.com/users/${encodeURIComponent(slug)}`),
    fetchJsonWithTimeout(
      fetchImpl,
      `https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(slug)}.bsky.social`
    ),
    fetchJsonWithTimeout(fetchImpl, `https://huggingface.co/api/users/${encodeURIComponent(slug)}/overview`),
  ]);

  const mapHit = (surface, res, url, availableStatus = [404], takenLabel = "TAKEN") => {
    const isTaken = res.status === 200;
    const isAvailable = availableStatus.includes(res.status);
    return {
      surface,
      status: isTaken ? takenLabel : isAvailable ? "AVAILABLE" : "UNVERIFIED",
      available: isAvailable,
      httpStatus: res.status,
      url,
    };
  };

  return [
    mapHit("npm", npm, `https://www.npmjs.com/package/${slug}`),
    mapHit("PyPI", pypi, `https://pypi.org/project/${slug}/`),
    mapHit("crates.io", crates, `https://crates.io/crates/${slug}`),
    mapHit("GitHub", github, `https://github.com/${slug}`),
    mapHit("Bluesky", bluesky, `https://bsky.app/profile/${slug}.bsky.social`, [400, 404]),
    mapHit("HuggingFace", huggingface, `https://huggingface.co/${slug}`),
  ];
}

export function buildVariantCandidates(slug) {
  const base = slug.replace(/-+/g, "-");
  return Array.from(
    new Set([`get-${base}`, `${base}-hq`, `${base}-labs`, `${base}-kit`, `use-${base}`])
  ).slice(0, 4);
}

export async function runBrandScan(inputName, { fetchImpl = fetch, tlds = TARGET_TLDS, includeVariants = false } = {}) {
  const slug = normalizeBrandSlug(inputName);
  const checkedAt = new Date().toISOString();

  const [domains, surfaces] = await Promise.all([
    Promise.all(tlds.map((tld) => checkDomainAvailability(slug, tld, fetchImpl))),
    checkRegistriesAndHandles(slug, fetchImpl),
  ]);

  const availableDomains = domains.filter((d) => d.available).map((d) => d.domain);
  const takenDomains = domains.filter((d) => d.status.startsWith("REGISTERED")).map((d) => d.domain);
  const availableSurfaces = surfaces.filter((s) => s.available).map((s) => s.surface);
  const takenSurfaces = surfaces.filter((s) => !s.available && s.status !== "UNVERIFIED").map((s) => s.surface);

  // Compute deterministic Brand Clearance Score (0..100)
  let score = 0;
  const comEntry = domains.find((d) => d.tld === "com");
  const aiEntry = domains.find((d) => d.tld === "ai");
  const devEntry = domains.find((d) => d.tld === "dev");
  const funEntry = domains.find((d) => d.tld === "fun");

  if (comEntry?.available) score += 26;
  if (aiEntry?.available) score += 14;
  if (devEntry?.available) score += 10;
  if (funEntry?.available) score += 8;

  const otherAvailableDomains = domains.filter(
    (d) => !["com", "ai", "dev", "fun"].includes(d.tld) && d.available
  ).length;
  score += Math.min(12, otherAvailableDomains * 3);

  for (const s of surfaces) {
    if (s.available) score += 5;
  }
  score = Math.max(0, Math.min(100, Math.round(score)));

  const grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 50 ? "C" : "D";
  const verdict = score >= 75 ? "LAUNCH_CLEAR" : score >= 45 ? "MIXED_COLLISIONS" : "HIGH_CONFLICT";
  const squattingRisk =
    takenSurfaces.includes("npm") || takenSurfaces.includes("PyPI") || takenDomains.includes(`${slug}.com`)
      ? "ELEVATED"
      : "LOW";

  let variants = [];
  if (includeVariants) {
    const candidates = buildVariantCandidates(slug);
    variants = await Promise.all(
      candidates.map(async (v) => {
        const [vCom, vDev, vNpm] = await Promise.all([
          checkDomainAvailability(v, "com", fetchImpl),
          checkDomainAvailability(v, "dev", fetchImpl),
          fetchJsonWithTimeout(fetchImpl, `https://registry.npmjs.org/${encodeURIComponent(v)}`),
        ]);
        return {
          slug: v,
          comAvailable: vCom.available,
          devAvailable: vDev.available,
          npmAvailable: vNpm.status === 404,
          cleanScore: (vCom.available ? 40 : 0) + (vDev.available ? 30 : 0) + (vNpm.status === 404 ? 30 : 0),
        };
      })
    );
  }

  return {
    slug,
    checkedAt,
    score,
    grade,
    verdict,
    squattingRisk,
    summary: {
      domainsChecked: domains.length,
      availableDomainsCount: availableDomains.length,
      availableDomains,
      takenDomains,
      surfacesChecked: surfaces.length,
      availableSurfaces,
      takenSurfaces,
    },
    domains,
    surfaces,
    variants,
    recommendations: [
      !comEntry?.available ? `${slug}.com is taken—consider ${slug}.dev or ${slug}.fun, or test clean variants like get-${slug}.` : `${slug}.com shows likely RDAP availability—register before public announcements.`,
      takenSurfaces.includes("npm") || takenSurfaces.includes("PyPI")
        ? `Package collision detected on ${takenSurfaces.filter((x) => x === "npm" || x === "PyPI").join(", ")}—reserve scoped org packages immediately.`
        : "npm and PyPI namespaces appear open—claim placeholder v0.0.1 packages prior to launch.",
      takenSurfaces.includes("GitHub")
        ? `GitHub slug '${slug}' is occupied—reserve '${slug}-hq' or '${slug}-labs' org handle.`
        : `GitHub slug '${slug}' appears available—claim the organization namespace before publishing docs.`,
    ],
  };
}
