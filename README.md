# seo-geo-audit-mcp — 100% Offline Technical SEO & GEO (AI Search) Audit MCP Server

Zero-dependency, **100% offline (zero network calls)** Node.js 20+ **Model Context Protocol (MCP)** server (`2024-11-05` `stdio` JSON-RPC 2.0) that gives **Claude Desktop, Cursor, Windsurf, and VS Code** 5 deterministic Technical SEO, Google Rich Results JSON-LD, `robots.txt` AI crawler, `llms.txt` v2.1, and Generative Engine Optimization (GEO) audit tools.

## Included MCP Tools (5)
| Tool | What It Audits |
|---|---|
| `audit_html_seo_and_og` | `<title>` length (30–60), meta description (120–160), single `<h1>`, canonical `<link>`, viewport, `lang`, OpenGraph (`og:title`/`description`/`image`), Twitter Card & `<img alt>` |
| `validate_jsonld_schema` | Extracts & validates `schema.org` JSON-LD blocks against required Google Rich Results properties (`Article`, `Product`, `SoftwareApplication`, `FAQPage`, `Organization`, `BreadcrumbList`) |
| `audit_robots_and_sitemap` | Audits `robots.txt` for `Sitemap:` directives, accidental global `Disallow: /`, and AI bot policies (`GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `OAI-SearchBot`) |
| `audit_llms_txt_v2` | Validates `llms.txt` against `llmstxt.org` v2.1 (H1, blockquote summary, `##` sections, Markdown links & token budget) |
| `score_content_readability_geo` | Scores Markdown/HTML copy for word count, readability, keyword density, and GEO citation readiness (headings, stats, tables, FAQs) |

## Quick Start
```bash
git clone https://github.com/OnTechnologyCo/seo-geo-audit-mcp.git
cd seo-geo-audit-mcp
node test_mcp.mjs   # Runs 3/3 stdio MCP JSON-RPC E2E tests
```

## Claude Desktop / Cursor Config
```json
{
  "mcpServers": {
    "seo-geo-audit": {
      "command": "node",
      "args": ["/absolute/path/to/seo-geo-audit-mcp/src/server.js"]
    }
  }
}
```

## Related SEO & AI Discovery Tools
- **Auto `llms.txt` v2.1 GitHub Action:** [llms-txt-generator-action](https://github.com/OnTechnologyCo/llms-txt-generator-action)
- **Live B2B SaaS Pricing & `/llms.txt` Apify Actor:** [saas-pricing-techstack-intel-actor](https://apify.com/billionman/saas-pricing-techstack-intel-actor)
- **6-in-1 Live Market Intel MCP:** [market-intel-mcp](https://github.com/OnTechnologyCo/market-intel-mcp)

## License
MIT © OnTechnologyCo
