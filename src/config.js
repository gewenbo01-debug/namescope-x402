/**
 * Core configuration for NameScope x402.
 */

export const SERVICE_ID = "namescope-x402";
export const SERVICE_NAME = "NameScope x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://namescope.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/namescope-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/namescope-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/namescope-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.NAMESCOPE_LICENSE_SECRET || "namescope-x402-brand-clearance-secret-2026";

export const PRICING = {
  deepAuditAtomic: "10000", // $0.01 USDC on Base
  launchKitUsd: 19,
  launchKitAtomic: 19_000_000,
};

export const TARGET_TLDS = ["com", "ai", "io", "dev", "app", "fun", "xyz", "co"];

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const BRAND_GUIDES = [
  {
    slug: "check-ai-domain-availability-rdap",
    title: "How to Check .com, .ai, and .dev Domain Availability via RDAP (No WHOIS Rate Limits)",
    description:
      "Replace brittle legacy port-43 WHOIS scrapers with official IANA RDAP and Cloudflare DNS-over-HTTPS checks for .com, .ai, .io, .dev, and .fun domains.",
    keyword: "rdap domain availability check",
    faqQ: "Why is RDAP better than WHOIS for checking domain availability in 2026?",
    faqA: "RDAP returns structured JSON over HTTPS with exact registration status, registrar, nameservers, and expiration dates directly from authoritative registry operators like Verisign and Identity Digital.",
    bodyParagraphs: [
      "Founders waste hours clicking through registrar search boxes that silently log queries or obscure whether a domain is actually registered vs parked at a $4,900 aftermarket price.",
      "NameScope x402 queries official RDAP registries alongside Cloudflare DNS-over-HTTPS in parallel so you get verifiable registration status, registrar metadata, and expiry dates in under one second.",
    ],
  },
  {
    slug: "npm-pypi-package-name-squatting",
    title: "Preventing npm, PyPI & crates.io Namespace Squatting Before Launch",
    description:
      "Verify whether your product slug is free across npm, PyPI, crates.io, and GitHub organizations simultaneously before printing docs or landing pages.",
    keyword: "npm pypi package name check",
    faqQ: "Why check npm and PyPI before buying a startup domain?",
    faqA: "If your SaaS brand is taken by an unrelated or malicious package on npm or PyPI, developers installing your CLI or SDK hit dependency confusion and brand split on day one.",
    bodyParagraphs: [
      "Shipping a dev tool under a great .com domain only to discover someone registered your exact package name on npm or PyPI forces awkward prefixes like @acme-hq/cli or py-acme-sdk.",
      "NameScope checks npm, PyPI, crates.io, and GitHub handles in a single call and generates clean conflict-free naming variants automatically.",
    ],
  },
  {
    slug: "saas-naming-checklist-2026",
    title: "2026 Indie SaaS & AI Agent Naming Checklist: 14 Surfaces to Clear in 10 Seconds",
    description:
      "A deterministic pre-launch clearance checklist covering 8 TLDs, 4 code registries, and social/AI handles so you never rebrand after Product Hunt launch.",
    keyword: "saas naming checklist",
    faqQ: "What happens if I skip namespace clearance before launching my SaaS?",
    faqA: "Rebranding after launch burns backlinks, invalidates OAuth/MCP identifiers, breaks npm/GitHub URLs, and confuses buyers searching your brand.",
    bodyParagraphs: [
      "Every early-stage rebrand costs days of DNS migration, broken canonical URLs, and lost SEO equity. Running a 14-surface deterministic check before writing your first landing page prevents costly collisions.",
      "Grab the $19 NameScope Launch Kit to automate daily RDAP expiry monitoring, registry reservation, and GitHub Action brand-lock checks.",
    ],
  },
  {
    slug: "rdap-vs-whois-api-for-agents",
    title: "RDAP vs WHOIS API for AI Coding Agents (x402 + MCP Integration)",
    description:
      "Give Claude, Cursor, and autonomous startup-builder agents deterministic domain and package collision tools over Remote MCP and Base USDC x402.",
    keyword: "rdap api for ai agents",
    faqQ: "Can AI agents verify domain and package availability without paid registrar API keys?",
    faqA: "Yes. NameScope x402 exposes check_brand_availability and deep_brand_audit over Streamable HTTP MCP and x402 Base USDC with zero registrar API keys required.",
    bodyParagraphs: [
      "LLMs routinely hallucinate available .com domains or unused npm packages when asked to brainstorm startup names. Grounding name generation in live RDAP and registry JSON eliminates false positives.",
      "Connect https://namescope.psyverse.fun/mcp or call GET /api/deep-check?name=... ($0.01 Base USDC) directly from any agent pipeline.",
    ],
  },
  {
    slug: "ai-agent-brand-handle-audit",
    title: "Checking GitHub, Bluesky & HuggingFace Handles for AI Products",
    description:
      "Audit developer and AI community handle availability across GitHub, Bluesky AT Protocol, and HuggingFace alongside domain RDAP records.",
    keyword: "ai brand handle checker",
    faqQ: "Which community handles matter most for AI developer tools?",
    faqA: "GitHub org/user slugs, npm/PyPI package names, HuggingFace organization namespaces, and Bluesky handles form the core discovery graph for AI engineers.",
    bodyParagraphs: [
      "Modern AI tools get discovered through GitHub repos, HuggingFace cards, MCP registries, and social threads before a user ever types a root domain.",
      "NameScope inspects all of these surfaces together and outputs a single Brand Clearance Score from 0 to 100 with shareable verification badges.",
    ],
  },
];
