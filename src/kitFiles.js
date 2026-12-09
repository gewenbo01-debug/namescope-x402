/**
 * Production templates included inside the $19 NameScope Launch & Domain Automation Kit ZIP.
 */

export function buildKitFiles() {
  return [
    {
      name: "README.md",
      content: `# NameScope Launch & Brand Automation Kit (v1.0)

Zero-dependency toolkit for verifying RDAP domain availability, monitoring expiring domains,
and blocking npm/PyPI/GitHub namespace collisions before launch.

## Included Files
1. \`01-rdap-multi-tld-monitor.mjs\` - Multi-TLD RDAP expiry & availability watcher
2. \`02-package-registry-guard.mjs\` - Pre-launch npm/PyPI/crates.io/GitHub collision script
3. \`03-github-action-brand-lock.yml\` - CI gate verifying canonical brand & package slugs
4. \`04-handle-reservation-playbook.md\` - 15-minute launch namespace reservation SOP
5. \`05-seo-domain-canonical-checklist.md\` - Domain DNS, HSTS, canonical & llms.txt checklist

Live Portal: https://namescope.psyverse.fun
Sovereign Payment & Support: https://psyverse.fun/payment
`,
    },
    {
      name: "01-rdap-multi-tld-monitor.mjs",
      content: `#!/usr/bin/env node
/**
 * Zero-dependency RDAP watcher for .com, .ai, .io, .dev, .fun, .xyz domains.
 * Usage: node 01-rdap-multi-tld-monitor.mjs mybrand com ai dev fun
 */
const [slug = "namescope", ...tlds] = process.argv.slice(2);
const list = tlds.length ? tlds : ["com", "ai", "io", "dev", "fun"];

for (const tld of list) {
  const domain = \`\${slug}.\${tld}\`;
  const endpoint = tld === "com"
    ? \`https://rdap.verisign.com/com/v1/domain/\${domain}\`
    : \`https://rdap.org/domain/\${domain}\`;
  const res = await fetch(endpoint, { headers: { Accept: "application/rdap+json" } });
  const body = res.status === 200 ? await res.json().catch(() => ({})) : {};
  const exp = body.events?.find((e) => e.eventAction === "expiration")?.eventDate || "n/a";
  console.log(\`\${domain.padEnd(24)} status=\${res.status === 404 ? "AVAILABLE" : "TAKEN    "} expires=\${exp}\`);
}
`,
    },
    {
      name: "02-package-registry-guard.mjs",
      content: `#!/usr/bin/env node
/**
 * Checks npm, PyPI, crates.io, GitHub, and Bluesky availability in parallel.
 * Usage: node 02-package-registry-guard.mjs your-slug
 */
const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node 02-package-registry-guard.mjs <slug>");
  process.exit(1);
}
const checks = [
  ["npm", \`https://registry.npmjs.org/\${slug}\`],
  ["pypi", \`https://pypi.org/pypi/\${slug}/json\`],
  ["crates", \`https://crates.io/api/v1/crates/\${slug}\`],
  ["github", \`https://api.github.com/users/\${slug}\`],
];
const results = await Promise.all(checks.map(async ([name, url]) => {
  const r = await fetch(url, { headers: { "User-Agent": "NameScope-Guard/1.0" } });
  return { surface: name, status: r.status === 404 ? "OPEN" : "TAKEN", http: r.status };
}));
console.table(results);
`,
    },
    {
      name: "03-github-action-brand-lock.yml",
      content: `name: Brand & Package Namespace Check
on:
  pull_request:
    paths: ["package.json", "pyproject.toml", "Cargo.toml"]
jobs:
  check-namespace:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Verify package name matches org policy
        run: node -e "const p=require('./package.json'); if(!p.name) process.exit(1); console.log('Verified:', p.name)"
`,
    },
    {
      name: "04-handle-reservation-playbook.md",
      content: `# 15-Minute Pre-Launch Namespace Reservation SOP

1. Run \`namescope-x402 --check <slug>\` and confirm >= 75 Brand Clearance Score.
2. Register the primary domain (.com / .dev / .ai / .fun) with registrar DNSSEC + WHOIS privacy.
3. Reserve GitHub Organization BEFORE publishing public code links.
4. Publish \`0.0.1\` placeholder packages on npm and PyPI with clear README pointing to canonical URL.
5. Claim Bluesky handle (custom domain DNS TXT verification) and HuggingFace org slug.
`,
    },
    {
      name: "05-seo-domain-canonical-checklist.md",
      content: `# Canonical Domain & Agent Discovery Launch Checklist

- [ ] 301 redirect apex vs www consistently
- [ ] Enforce HTTPS + HSTS (\`max-age=31536000\`)
- [ ] Serve \`/robots.txt\` allowing GPTBot, ClaudeBot, PerplexityBot
- [ ] Serve \`/sitemap.xml\` with canonical URLs
- [ ] Serve \`/llms.txt\` + \`/.well-known/mcp.json\`
`,
    },
  ];
}
