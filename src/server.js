#!/usr/bin/env node
import readline from 'node:readline';
import {
  auditHtmlSeoAndOg,
  validateJsonLdSchema,
  auditRobotsAndSitemap,
  auditLlmsTxtV2,
  scoreContentReadabilityGeo
} from './seo.js';

const SERVER_INFO = {
  name: 'seo-geo-audit-mcp',
  version: '1.0.0'
};

const TOOL_DEFINITIONS = [
  {
    name: 'audit_html_seo_and_og',
    description: '100% offline HTML Technical SEO, OpenGraph, Twitter Card, canonical, H1, viewport, and image alt auditor.',
    inputSchema: {
      type: 'object',
      properties: { html: { type: 'string', description: 'Raw HTML document string.' } },
      required: ['html']
    }
  },
  {
    name: 'validate_jsonld_schema',
    description: '100% offline schema.org JSON-LD & Google Rich Results validator (Article, Product, SoftwareApplication, FAQPage, Organization).',
    inputSchema: {
      type: 'object',
      properties: { inputText: { type: 'string', description: 'Raw HTML containing JSON-LD scripts or raw JSON-LD string.' } },
      required: ['inputText']
    }
  },
  {
    name: 'audit_robots_and_sitemap',
    description: '100% offline robots.txt auditor checking Sitemap directives, accidental Disallow:/, and AI crawler rules (GPTBot, ClaudeBot, PerplexityBot).',
    inputSchema: {
      type: 'object',
      properties: { robotsTxt: { type: 'string', description: 'Raw robots.txt content.' } },
      required: ['robotsTxt']
    }
  },
  {
    name: 'audit_llms_txt_v2',
    description: '100% offline llmstxt.org v2.1 compliance & token-budget validator for llms.txt files.',
    inputSchema: {
      type: 'object',
      properties: { content: { type: 'string', description: 'Raw llms.txt Markdown content.' } },
      required: ['content']
    }
  },
  {
    name: 'score_content_readability_geo',
    description: 'Score Markdown/HTML copy offline for word count, sentence readability, keyword density, and Generative Engine Optimization (GEO) citation readiness.',
    inputSchema: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'Raw Markdown or HTML content.' },
        targetKeyword: { type: 'string', description: 'Optional target SEO keyword.', default: '' }
      },
      required: ['content']
    }
  }
];

function executeTool(name, args = {}) {
  if (name === 'audit_html_seo_and_og') return auditHtmlSeoAndOg(args.html);
  if (name === 'validate_jsonld_schema') return validateJsonLdSchema(args.inputText);
  if (name === 'audit_robots_and_sitemap') return auditRobotsAndSitemap(args.robotsTxt);
  if (name === 'audit_llms_txt_v2') return auditLlmsTxtV2(args.content);
  if (name === 'score_content_readability_geo') return scoreContentReadabilityGeo(args.content, args.targetKeyword);
  throw new Error(`Unknown tool: ${name}`);
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function handleRequest(req) {
  const { id, method, params } = req;
  if (method === 'initialize') {
    return send({
      jsonrpc: '2.0',
      id,
      result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: SERVER_INFO }
    });
  }
  if (method === 'notifications/initialized') return;
  if (method === 'ping') return send({ jsonrpc: '2.0', id, result: {} });
  if (method === 'tools/list') return send({ jsonrpc: '2.0', id, result: { tools: TOOL_DEFINITIONS } });
  if (method === 'tools/call') {
    try {
      const data = executeTool(params?.name, params?.arguments || {});
      return send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] } });
    } catch (err) {
      return send({ jsonrpc: '2.0', id, result: { isError: true, content: [{ type: 'text', text: String(err?.message || err) }] } });
    }
  }
  if (id !== undefined) {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleRequest(JSON.parse(trimmed));
  } catch (err) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: `Parse error: ${err?.message || String(err)}` } });
  }
});
