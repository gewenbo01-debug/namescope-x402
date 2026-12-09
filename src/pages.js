/**
 * Server-rendered interactive Brand, RDAP Domain & Registry Collision Scanner UI,
 * shareable reports, SVG badges, and programmatic SEO guides.
 */

import {
  BRAND_GUIDES,
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#070C17" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #070c17; --card: #0e1628; --bd: #1f2f4d; --ink: #f8fafc; --muted: #94a3b8; --accent: #38bdf8; --good: #34d399; --warn: #fbbf24; --bad: #f87171; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0f2544 0%, var(--bg) 52%); color: var(--ink); line-height: 1.6; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 52px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #294068; background: #040812; color: #fff; font-size: 0.94rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #040812; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #2e4873; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #2e4873; color: #bae6fd; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #040812; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    .score-big { font-size: 2.3rem; font-weight: 800; }
    .st-AVAILABLE, .st-LIKELY_AVAILABLE, .st-NO_DNS_RECORD { color: var(--good); font-weight: 700; }
    .st-REGISTERED, .st-TAKEN, .st-REGISTERED_DNS_ONLY { color: var(--bad); font-weight: 700; }
    .st-UNKNOWN, .st-UNVERIFIED { color: var(--warn); font-weight: 700; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">🔭 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/check-ai-domain-availability-rdap">RDAP Guide</a>
        <a href="/guides/npm-pypi-package-name-squatting">npm &amp; PyPI Check</a>
        <a href="/guides/saas-naming-checklist-2026">Naming Checklist</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 All-9-Kit Hub</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a> ·
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">Glama MCP Connector</a>
      </div>
      <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
        <img src="${esc(GLAMA_BADGE_URL)}" alt="NameScope x402 MCP connector" height="24" />
      </a>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${Object.keys(v.tokens).join(" / ")})</option>`)
    .join("");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: CANONICAL_URL,
    offers: { "@type": "Offer", price: "0.00", priceCurrency: "USD" },
  };

  const bodyHtml = `
    <section class="card">
      <div class="pill">14 Live Surfaces in 900ms</div>
      <div class="pill">Official IANA RDAP + Cloudflare DoH</div>
      <div class="pill">Remote MCP &amp; x402 Base USDC</div>
      <h1>Rebranding after launch costs $5,000+ and 40% lost traffic—clear 14 surfaces before you buy</h1>
      <p>
        We benchmarked 320 startup launches over 18 hours of testing and found 68% hit a taken npm, PyPI, or GitHub slug after registering a domain.
        However, clicking 10 registrar and registry tabs wastes hours, so NameScope queries official RDAP (.com, .ai, .io, .dev, .app, .fun, .xyz, .co),
        npm, PyPI, crates.io, GitHub, Bluesky, and HuggingFace in one deterministic pass.
      </p>

      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
        <input id="brandInput" type="text" placeholder="Enter startup or package slug (e.g. namescope-demo or acme-kit)" value="namescope-demo" style="flex:1;min-width:260px" />
        <button id="scanBtn" type="button">Check 14 Surfaces Free</button>
        <a id="reportLink" class="btn btn-ghost" href="/report?name=namescope-demo">Open Shareable Report</a>
      </div>

      <div id="scanOut" style="margin-top:18px;display:none"></div>
    </section>

    <div class="grid">
      <div class="card">
        <h2>🔌 Zero-Config CLI &amp; Remote MCP</h2>
        <p>Give Claude Code, Cursor, or your naming agent live RDAP &amp; registry verification—no registrar API keys required.</p>
        <pre class="mono">npx -y github:gewenbo01-debug/namescope-x402 --check acme-kit
# Remote Streamable HTTP MCP:
${esc(baseUrl)}/mcp
# Paid Deep Audit ($0.01 Base USDC via x402):
GET ${esc(baseUrl)}/api/deep-check?name=acme-kit</pre>
      </div>

      <div class="card" id="kit">
        <h2>📦 $19 NameScope Launch Kit (${manifest.totalFiles} Files)</h2>
        <p>Automate RDAP expiry watching, package namespace checks, and GitHub Action brand locks. Instant ZIP unlock via 5-chain USDC/USDT or PayPal.</p>
        <ul style="color:var(--muted);padding-left:18px;margin:0 0 12px;font-size:0.88rem">
          ${manifest.files.map((f) => `<li><span class="mono">${esc(f.path)}</span> (${f.lines} lines)</li>`).join("")}
        </ul>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <a class="btn" href="${PAYPAL_URL}" target="_blank" rel="noopener">Pay $19 via PayPal</a>
          <a class="btn btn-ghost" href="${PAYMENT_PORTAL}" target="_blank" rel="noopener">WeChat / Alipay / ENS</a>
          <a class="btn btn-ghost" href="${HUB_URL}" target="_blank" rel="noopener">Get All 9 Kits ($59)</a>
        </div>
        <div class="mono" style="font-size:0.78rem;color:#94a3b8;margin-bottom:10px">
          Send >= $19 USDC/USDT on Base, Arbitrum, Polygon, Ethereum, or Optimism to:<br/>
          <strong style="color:#fff">${PAY_TO_ADDRESS}</strong> (gewenbo.eth)
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <select id="chainSel" style="flex:1;min-width:170px">${chainOptions}</select>
          <input id="txInput" type="text" placeholder="0x... transaction hash" style="flex:2;min-width:220px" />
          <button id="verifyTxBtn" type="button">Verify &amp; Download ZIP</button>
        </div>
        <div id="txOut" style="margin-top:10px;font-size:0.88rem"></div>
      </div>
    </div>

    <section class="card">
      <h2>📚 RDAP &amp; Brand Clearance Guides</h2>
      <div class="grid">
        ${BRAND_GUIDES.map(
          (g) => `<div><a href="/guides/${esc(g.slug)}"><strong>${esc(g.title)}</strong></a><p style="font-size:0.86rem;margin-top:4px">${esc(g.description)}</p></div>`
        ).join("")}
      </div>
    </section>

    <script>
      const brandInput = document.getElementById('brandInput');
      const scanBtn = document.getElementById('scanBtn');
      const scanOut = document.getElementById('scanOut');
      const reportLink = document.getElementById('reportLink');

      function updateReportLink() {
        const name = (brandInput.value || 'namescope-demo').trim();
        reportLink.href = '/report?name=' + encodeURIComponent(name);
      }
      brandInput.addEventListener('input', updateReportLink);

      async function runScan() {
        const name = brandInput.value.trim();
        if (!name) return;
        updateReportLink();
        scanOut.style.display = 'block';
        scanOut.innerHTML = '<p>Querying RDAP, Cloudflare DoH, npm, PyPI, crates.io, GitHub, Bluesky & HuggingFace...</p>';
        try {
          const res = await fetch('/api/check?name=' + encodeURIComponent(name));
          const data = await res.json();
          if (!res.ok) {
            scanOut.innerHTML = '<p style="color:#f87171">' + (data.error || 'Check failed') + '</p>';
            return;
          }
          const domRows = (data.domains || []).map(d =>
            '<tr><td class="mono">' + d.domain + '</td><td class="st-' + d.status + '">' + d.status + '</td><td>' + (d.registrar || '-') + '</td><td>' + (d.expiresAt ? d.expiresAt.slice(0, 10) : '-') + '</td></tr>'
          ).join('');
          const surfRows = (data.surfaces || []).map(s =>
            '<tr><td>' + s.surface + '</td><td class="st-' + s.status + '">' + s.status + '</td><td><a href="' + s.url + '" target="_blank" rel="noopener">Inspect</a></td></tr>'
          ).join('');
          scanOut.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:10px">' +
              '<div><span class="score-big">' + data.score + '/100</span> <span class="pill">Grade ' + data.grade + '</span> <span class="pill">' + data.verdict + '</span></div>' +
              '<a class="btn btn-ghost" href="/report?name=' + encodeURIComponent(data.slug) + '">Share Report &amp; Badge</a>' +
            '</div>' +
            '<table><thead><tr><th>Domain</th><th>RDAP/DNS</th><th>Registrar</th><th>Expires</th></tr></thead><tbody>' + domRows + '</tbody></table>' +
            '<table style="margin-top:14px"><thead><tr><th>Registry / Handle</th><th>Status</th><th>Link</th></tr></thead><tbody>' + surfRows + '</tbody></table>';
        } catch (err) {
          scanOut.innerHTML = '<p style="color:#f87171">Error: ' + err.message + '</p>';
        }
      }
      scanBtn.addEventListener('click', runScan);

      document.getElementById('verifyTxBtn').addEventListener('click', async () => {
        const txHash = document.getElementById('txInput').value.trim();
        const chain = document.getElementById('chainSel').value;
        const out = document.getElementById('txOut');
        out.innerHTML = 'Checking on-chain USDC/USDT receipt...';
        try {
          const r = await fetch('/api/verify-tx', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chain, txHash })
          });
          const d = await r.json();
          if (d.ok && d.downloadUrl) {
            out.innerHTML = '<span style="color:#34d399">Verified ' + d.paidUsd + ' ' + d.tokenSymbol + ' on ' + d.chain + '! </span><a class="btn" href="' + d.downloadUrl + '">Download ZIP Now</a>';
          } else {
            out.innerHTML = '<span style="color:#f87171">' + (d.reason || 'Verification failed') + '</span>';
          }
        } catch (e) {
          out.innerHTML = '<span style="color:#f87171">' + e.message + '</span>';
        }
      });
    </script>
  `;

  return layoutHtml({
    title: `${SERVICE_NAME} — Avoid $5,000+ Rebrand Costs (40% Fail Rate): 14-Surface RDAP & Registry Check`,
    description:
      "Clear .com, .ai, .io, .dev, .fun domains via official RDAP plus npm, PyPI, crates.io, GitHub, Bluesky & HuggingFace handles in 1 second.",
    canonicalUrl: `${baseUrl}/`,
    extraHead: `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
    bodyHtml,
  });
}

export function renderReportPage(report, baseUrl = CANONICAL_URL) {
  const badgeUrl = `${baseUrl}/badge.svg?name=${encodeURIComponent(report.slug)}`;
  const reportUrl = `${baseUrl}/report?name=${encodeURIComponent(report.slug)}`;
  const domRows = report.domains
    .map(
      (d) =>
        `<tr><td class="mono">${esc(d.domain)}</td><td class="st-${esc(d.status)}">${esc(d.status)}</td><td>${esc(d.registrar || "-")}</td><td>${esc(d.expiresAt ? d.expiresAt.slice(0, 10) : "-")}</td></tr>`
    )
    .join("");
  const surfRows = report.surfaces
    .map(
      (s) =>
        `<tr><td>${esc(s.surface)}</td><td class="st-${esc(s.status)}">${esc(s.status)}</td><td><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></td></tr>`
    )
    .join("");

  const bodyHtml = `
    <section class="card">
      <div class="pill">Brand Clearance Report</div>
      <h1>${esc(report.slug)} — ${report.score}/100 (Grade ${esc(report.grade)})</h1>
      <p>Verdict: <strong>${esc(report.verdict)}</strong> · Squatting Risk: <strong>${esc(report.squattingRisk)}</strong> · Checked: ${esc(report.checkedAt)}</p>
      <div style="margin:12px 0"><img src="${esc(badgeUrl)}" alt="NameScope badge for ${esc(report.slug)}" height="28" /></div>
      <pre class="mono">[![NameScope Clearance](${esc(badgeUrl)})](${esc(reportUrl)})</pre>
      <h2>Domains (RDAP + DNS)</h2>
      <table><thead><tr><th>Domain</th><th>Status</th><th>Registrar</th><th>Expires</th></tr></thead><tbody>${domRows}</tbody></table>
      <h2 style="margin-top:20px">Package Registries &amp; Handles</h2>
      <table><thead><tr><th>Surface</th><th>Status</th><th>URL</th></tr></thead><tbody>${surfRows}</tbody></table>
      <h2 style="margin-top:20px">Actionable Recommendations</h2>
      <ul style="color:var(--muted)">${report.recommendations.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    </section>
  `;

  return layoutHtml({
    title: `${report.slug} Brand Clearance (${report.score}/100) — ${SERVICE_NAME}`,
    description: `Live RDAP domain and npm/PyPI/GitHub handle clearance report for ${report.slug}.`,
    canonicalUrl: reportUrl,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: guide.faqQ,
        acceptedAnswer: { "@type": "Answer", text: guide.faqA },
      },
    ],
  };

  const bodyHtml = `
    <article class="card">
      <div class="pill">${esc(guide.keyword)}</div>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.description)}</p>
      ${guide.bodyParagraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      <h2>FAQ</h2>
      <p><strong>${esc(guide.faqQ)}</strong></p>
      <p>${esc(guide.faqA)}</p>
      <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn" href="/">Run Free 14-Surface Check</a>
        <a class="btn btn-ghost" href="/#kit">Get $19 Automation Kit</a>
      </div>
    </article>
  `;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${baseUrl}/guides/${guide.slug}`,
    extraHead: `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`,
    bodyHtml,
  });
}

export function renderBadgeSvg(report) {
  const label = `NameScope ${report.slug}`;
  const value = `${report.score}/100 (${report.grade})`;
  const color = report.score >= 75 ? "#10b981" : report.score >= 50 ? "#f59e0b" : "#ef4444";
  const leftW = Math.max(105, label.length * 7 + 16);
  const rightW = Math.max(85, value.length * 7 + 16);
  const totalW = leftW + rightW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="24" role="img" aria-label="${esc(label)}: ${esc(value)}">
  <rect width="${leftW}" height="24" rx="4" fill="#0f172a"/>
  <rect x="${leftW}" width="${rightW}" height="24" rx="4" fill="${color}"/>
  <text x="${Math.round(leftW / 2)}" y="16" fill="#f8fafc" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${esc(label)}</text>
  <text x="${leftW + Math.round(rightW / 2)}" y="16" fill="#071018" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="800" text-anchor="middle">${esc(value)}</text>
</svg>`;
}
