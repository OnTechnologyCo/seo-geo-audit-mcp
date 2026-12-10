import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const proc = spawn(process.execPath, [path.join(__dirname, 'src', 'server.js')], { stdio: ['pipe', 'pipe', 'pipe'] });
const rl = readline.createInterface({ input: proc.stdout });
const pending = new Map();

rl.on('line', (line) => {
  const msg = JSON.parse(line);
  if (msg.id !== undefined && pending.has(msg.id)) {
    const resolve = pending.get(msg.id);
    pending.delete(msg.id);
    resolve(msg);
  }
});

function rpc(id, method, params = {}) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout on ${method}`)), 10000);
    pending.set(id, (res) => { clearTimeout(timer); resolve(res); });
    proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });
}

try {
  const init = await rpc(1, 'initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } });
  assert.equal(init.result.serverInfo.name, 'seo-geo-audit-mcp');

  const list = await rpc(2, 'tools/list');
  assert.equal(list.result.tools.length, 5);
  console.log('TEST 1 (MCP initialize + tools/list 5 SEO/GEO tools): PASS');

  const seo = await rpc(3, 'tools/call', {
    name: 'audit_html_seo_and_og',
    arguments: { html: '<html lang="en"><head><title>Fast Cloud API Guide for Developers in 2026</title><meta name="description" content="Complete technical guide to building fast, reliable, low-latency cloud APIs with zero-downtime deployment patterns and benchmarks."><link rel="canonical" href="https://example.com/guide"><meta name="viewport" content="width=device-width, initial-scale=1"><meta property="og:title" content="Cloud API Guide"><meta property="og:description" content="Guide"><meta property="og:image" content="https://example.com/og.png"><meta name="twitter:card" content="summary_large_image"></head><body><h1>Cloud API Guide</h1></body></html>' }
  });
  const seoData = JSON.parse(seo.result.content[0].text);
  assert.equal(seoData.score, 100);
  console.log('TEST 2 (audit_html_seo_and_og): PASS | score=', seoData.score, 'grade=', seoData.grade);

  const ld = await rpc(4, 'tools/call', {
    name: 'validate_jsonld_schema',
    arguments: { inputText: JSON.stringify({ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'SEO MCP', applicationCategory: 'DeveloperApplication', operatingSystem: 'Any' }) }
  });
  const ldData = JSON.parse(ld.result.content[0].text);
  assert.equal(ldData.valid, true);
  assert.deepEqual(ldData.typesFound, ['SoftwareApplication']);
  console.log('TEST 3 (validate_jsonld_schema): PASS | types=', ldData.typesFound.join(','));
} finally {
  proc.kill();
}
