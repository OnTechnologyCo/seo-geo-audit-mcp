function issue(id, severity, message, fix) {
  return { id, severity, message, fix };
}

function gradeFromScore(score) {
  return score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
}

export function auditHtmlSeoAndOg(html = '') {
  const s = String(html || '');
  const issues = [];
  let penalty = 0;
  const add = (id, severity, msg, fix, pts) => {
    issues.push(issue(id, severity, msg, fix));
    penalty += pts;
  };

  const title = (s.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim();
  if (!title) add('SEO-001', 'HIGH', 'Missing <title> tag', 'Add a descriptive 30-60 character <title>.', 20);
  else if (title.length < 25 || title.length > 65) add('SEO-002', 'MEDIUM', `Title length (${title.length} chars) outside ideal 30-60 range`, 'Keep title concise between 30 and 60 characters.', 8);

  const desc = (s.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]
    || s.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1] || '').trim();
  if (!desc) add('SEO-003', 'HIGH', 'Missing meta description', 'Add a 120-160 character <meta name="description">.', 15);
  else if (desc.length < 70 || desc.length > 165) add('SEO-004', 'LOW', `Meta description length (${desc.length} chars) outside 120-160 range`, 'Tune meta description to 120-160 chars.', 5);

  const h1Count = (s.match(/<h1\b[^>]*>/gi) || []).length;
  if (h1Count === 0) add('SEO-005', 'HIGH', 'Missing <h1> heading', 'Include exactly one primary <h1> heading.', 12);
  else if (h1Count > 1) add('SEO-006', 'LOW', `Multiple <h1> tags detected (${h1Count})`, 'Use a single <h1> and <h2>/<h3> for hierarchy.', 5);

  const hasCanonical = /<link[^>]+rel=["']canonical["'][^>]*>/i.test(s);
  if (!hasCanonical) add('SEO-007', 'MEDIUM', 'Missing canonical link tag', 'Add <link rel="canonical" href="https://...">.', 10);

  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(s);
  if (!hasViewport) add('SEO-008', 'MEDIUM', 'Missing mobile viewport meta tag', 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.', 8);

  const hasLang = /<html[^>]+lang=["'][a-z]{2}/i.test(s);
  if (!hasLang) add('SEO-009', 'LOW', 'Missing lang attribute on <html>', 'Add lang="en" (or appropriate BCP-47 tag) to <html>.', 5);

  const hasOgTitle = /property=["']og:title["']/i.test(s);
  const hasOgDesc = /property=["']og:description["']/i.test(s);
  const hasOgImage = /property=["']og:image["']/i.test(s);
  if (!hasOgTitle || !hasOgDesc || !hasOgImage) {
    add('OG-001', 'MEDIUM', 'Incomplete OpenGraph tags (og:title, og:description, og:image)', 'Include all three core OpenGraph tags for rich social previews.', 10);
  }

  const hasTwitter = /name=["']twitter:card["']/i.test(s);
  if (!hasTwitter) add('OG-002', 'LOW', 'Missing twitter:card meta tag', 'Add <meta name="twitter:card" content="summary_large_image">.', 4);

  const imgs = s.match(/<img\b[^>]*>/gi) || [];
  const missingAlt = imgs.filter((tag) => !/\balt=["'][^"']+["']/i.test(tag)).length;
  if (missingAlt > 0) add('A11Y-001', 'MEDIUM', `${missingAlt} <img> tag(s) missing descriptive alt text`, 'Add meaningful alt attributes to all content images.', 8);

  const score = Math.max(0, 100 - penalty);
  return {
    score,
    grade: gradeFromScore(score),
    title,
    descriptionLength: desc.length,
    h1Count,
    hasCanonical,
    openGraphComplete: hasOgTitle && hasOgDesc && hasOgImage,
    issueCount: issues.length,
    issues
  };
}

const REQUIRED_SCHEMA_FIELDS = {
  Article: ['headline', 'author', 'datePublished'],
  BlogPosting: ['headline', 'author', 'datePublished'],
  Product: ['name', 'offers'],
  SoftwareApplication: ['name', 'applicationCategory', 'operatingSystem'],
  FAQPage: ['mainEntity'],
  Organization: ['name', 'url'],
  BreadcrumbList: ['itemListElement']
};

export function validateJsonLdSchema(inputText = '') {
  const s = String(inputText || '').trim();
  const blocks = [];
  const scriptRe = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = scriptRe.exec(s)) !== null) blocks.push(m[1].trim());
  if (blocks.length === 0 && (s.startsWith('{') || s.startsWith('['))) blocks.push(s);

  if (blocks.length === 0) {
    return { valid: false, schemaCount: 0, issues: [issue('LD-000', 'HIGH', 'No JSON-LD block found', 'Add <script type="application/ld+json"> with schema.org markup.')] };
  }

  const issues = [];
  const typesFound = [];
  blocks.forEach((raw, idx) => {
    let obj;
    try {
      obj = JSON.parse(raw);
    } catch (err) {
      issues.push(issue('LD-001', 'CRITICAL', `JSON-LD block #${idx + 1} invalid JSON: ${err.message}`, 'Fix JSON syntax errors.'));
      return;
    }
    const items = Array.isArray(obj) ? obj : (Array.isArray(obj['@graph']) ? obj['@graph'] : [obj]);
    if (!obj['@context'] || !/schema\.org/i.test(String(obj['@context']))) {
      issues.push(issue('LD-002', 'HIGH', `Block #${idx + 1} missing schema.org @context`, 'Set "@context": "https://schema.org".'));
    }
    for (const item of items) {
      const t = item['@type'];
      if (!t) {
        issues.push(issue('LD-003', 'HIGH', `Item in block #${idx + 1} missing @type`, 'Specify a valid schema.org @type.'));
        continue;
      }
      typesFound.push(t);
      const req = REQUIRED_SCHEMA_FIELDS[t] || [];
      for (const field of req) {
        if (item[field] === undefined || item[field] === null || item[field] === '') {
          issues.push(issue('LD-004', 'MEDIUM', `${t} missing recommended Google Rich Results field "${field}"`, `Add "${field}" to your ${t} JSON-LD object.`));
        }
      }
    }
  });

  return {
    valid: issues.filter((x) => x.severity === 'CRITICAL' || x.severity === 'HIGH').length === 0,
    schemaCount: blocks.length,
    typesFound,
    issueCount: issues.length,
    issues
  };
}

export function auditRobotsAndSitemap(robotsTxt = '') {
  const s = String(robotsTxt || '');
  const lines = s.split(/\r?\n/).map((l) => l.trim());
  const issues = [];
  const hasSitemap = lines.some((l) => /^sitemap:\s*https?:\/\//i.test(l));
  if (!hasSitemap) issues.push(issue('ROB-001', 'MEDIUM', 'Missing Sitemap directive', 'Add "Sitemap: https://yourdomain.com/sitemap.xml".'));

  const blocksAll = /user-agent:\s*\*[\s\S]{0,120}disallow:\s*\/\s*(?:\r?\n|$)/i.test(s);
  if (blocksAll) issues.push(issue('ROB-002', 'CRITICAL', 'Global Disallow: / blocks all search engines', 'Restrict Disallow only to private paths like /admin/.'));

  const aiBots = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'OAI-SearchBot'];
  const aiBotPolicies = {};
  for (const bot of aiBots) {
    const re = new RegExp(`user-agent:\\s*${bot}[\\s\\S]{0,120}(disallow|allow):\\s*([^\\r\\n]+)`, 'i');
    const match = s.match(re);
    aiBotPolicies[bot] = match ? `${match[1]}: ${match[2].trim()}` : 'inherits *';
  }

  return {
    hasSitemap,
    blocksAllSearchEngines: blocksAll,
    aiBotPolicies,
    issueCount: issues.length,
    issues
  };
}

export function auditLlmsTxtV2(content = '') {
  const s = String(content || '').trim();
  const issues = [];
  let score = 100;

  if (!/^#\s+\S+/m.test(s)) {
    issues.push(issue('LLMS-001', 'HIGH', 'Missing required H1 site title (# Title)', 'Start llms.txt with an H1 heading.', ));
    score -= 30;
  }
  if (!/^>\s+\S+/m.test(s)) {
    issues.push(issue('LLMS-002', 'MEDIUM', 'Missing blockquote summary (> Summary)', 'Add a concise blockquote summary right after the H1.'));
    score -= 20;
  }
  const sections = (s.match(/^##\s+.+$/gm) || []).length;
  if (sections === 0) {
    issues.push(issue('LLMS-003', 'MEDIUM', 'No H2 (##) sections organizing links', 'Group documentation links under ## headings.'));
    score -= 20;
  }
  const links = (s.match(/-\s+\[[^\]]+\]\([^)]+\)/g) || []).length;
  if (links === 0) {
    issues.push(issue('LLMS-004', 'HIGH', 'No Markdown list links (- [Title](url)) found', 'Add structured Markdown links with concise descriptions.'));
    score -= 30;
  }

  const estimatedTokens = Math.ceil(s.length / 4);
  if (estimatedTokens > 12000) {
    issues.push(issue('LLMS-005', 'LOW', `llms.txt is large (~${estimatedTokens} tokens)`, 'Keep llms.txt concise and move full text to llms-full.txt.'));
    score -= 10;
  }

  score = Math.max(0, score);
  return {
    compliantV2: score >= 80,
    score,
    grade: gradeFromScore(score),
    sectionCount: sections,
    linkCount: links,
    estimatedTokens,
    issues
  };
}

export function scoreContentReadabilityGeo(content = '', targetKeyword = '') {
  const plain = String(content || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = plain ? plain.split(/\s+/).filter(Boolean) : [];
  const sentences = plain.split(/[.!?]+/).filter((x) => x.trim().length > 0);
  const avgWordsPerSentence = sentences.length > 0 ? Math.round((words.length / sentences.length) * 10) / 10 : 0;

  const hasTables = /\|.+\|/.test(content) || /<table\b/i.test(content);
  const hasStats = /\b\d+(?:\.\d+)?%|\$\d+/.test(plain);
  const hasHeadings = /^#{2,3}\s+/m.test(content) || /<h[23]\b/i.test(content);
  const hasFaq = /\bFAQ\b|frequently asked|\?\s*$/im.test(content);

  let geoScore = 30;
  if (words.length >= 300) geoScore += 20;
  else if (words.length >= 120) geoScore += 10;
  if (hasHeadings) geoScore += 15;
  if (hasStats) geoScore += 15;
  if (hasTables) geoScore += 10;
  if (hasFaq) geoScore += 10;

  let keywordCount = 0;
  let keywordDensityPct = 0;
  if (targetKeyword && words.length > 0) {
    const kw = String(targetKeyword).trim().toLowerCase();
    const re = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    keywordCount = (plain.toLowerCase().match(re) || []).length;
    keywordDensityPct = Math.round((keywordCount / words.length) * 10000) / 100;
  }

  return {
    wordCount: words.length,
    sentenceCount: sentences.length,
    avgWordsPerSentence,
    geoCitationScore: Math.min(100, geoScore),
    grade: gradeFromScore(Math.min(100, geoScore)),
    signals: { hasHeadings, hasStats, hasTables, hasFaq },
    keywordCount,
    keywordDensityPct
  };
}
