/**
 * 8bitAI Scoring Module
 * Calculates an AI visibility score from crawl data.
 */

const pass = (text) => ({ text, pass: true });
const fail = (text) => ({ text, pass: false });

function scoreAiVisibility(crawlData) {
  const findings = [];
  const recommendations = [];
  let score = 0;

  // llms.txt exists (25 pts)
  if (crawlData.llmsTxt.exists) {
    score += 25;
    findings.push(pass('llms.txt file found — AI agents can discover site context'));
  } else {
    findings.push(fail('No llms.txt file — AI agents have no structured site summary'));
    recommendations.push('Create an /llms.txt file that describes your site, its purpose, key pages, and API docs. Use the "Generate llms.txt" button above to auto-generate one.');
  }

  // Schema markup / structured data (25 pts)
  if (crawlData.html.schemaMarkup && crawlData.html.schemaMarkup.length > 0) {
    score += 25;
    findings.push(pass(`Structured data found (${crawlData.html.schemaMarkup.length} schema block${crawlData.html.schemaMarkup.length > 1 ? 's' : ''})`));
  } else {
    findings.push(fail('No structured data / schema markup found'));
    recommendations.push('Add JSON-LD structured data to your page. Example:\n<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"Organization","name":"Your Site","url":"https://yoursite.com"}\n</script>');
  }

  // Good meta description (25 pts)
  if (crawlData.html.metaDescription && crawlData.html.metaDescription.length > 50) {
    score += 25;
    findings.push(pass('Meta description present and descriptive'));
  } else if (crawlData.html.metaDescription) {
    score += 10;
    findings.push(fail('Meta description present but short (under 50 chars)'));
    recommendations.push('Expand your meta description to 50-160 characters. Include what the site does and who it\'s for — AI models use this as a concise page summary.');
  } else {
    findings.push(fail('No meta description — AI models lack page context'));
    recommendations.push('Add a meta description tag to your <head>:\n<meta name="description" content="A clear 50-160 character summary of what this page does and who it serves.">');
  }

  // Robots.txt allows AI crawlers (25 pts)
  if (crawlData.robotsTxt.exists) {
    const content = (crawlData.robotsTxt.content || '').toLowerCase();
    const aiCrawlers = ['gptbot', 'claude-web', 'claudebot', 'ccbot', 'google-extended', 'anthropic-ai', 'chatgpt-user'];
    const blockedCrawlers = aiCrawlers.filter(c => content.includes(c.toLowerCase()));

    if (blockedCrawlers.length === 0) {
      score += 25;
      findings.push(pass('robots.txt does not block known AI crawlers'));
    } else if (blockedCrawlers.length <= 2) {
      score += 15;
      findings.push(fail(`robots.txt blocks ${blockedCrawlers.length} AI crawler(s): ${blockedCrawlers.join(', ')}`));
      recommendations.push(`Remove or comment out the Disallow rules for ${blockedCrawlers.join(', ')} in your robots.txt. Change:\nUser-agent: ${blockedCrawlers[0]}\nDisallow: /\n\nTo:\nUser-agent: ${blockedCrawlers[0]}\nAllow: /`);
    } else {
      score += 5;
      findings.push(fail(`robots.txt blocks ${blockedCrawlers.length} AI crawlers: ${blockedCrawlers.join(', ')}`));
      recommendations.push(`Your robots.txt blocks ${blockedCrawlers.length} AI crawlers. Remove their User-agent/Disallow blocks to let AI models discover and reference your content.`);
    }
  } else {
    score += 25;
    findings.push(pass('No robots.txt — all crawlers allowed by default'));
  }

  return { score: Math.min(score, 100), label: 'AI Visibility', findings, recommendations };
}

function scoreSecurityHeaders(crawlData) {
  const findings = [];
  const recommendations = [];
  let score = 0;
  const headers = crawlData.headers || {};

  const checks = [
    { header: 'x-frame-options', label: 'X-Frame-Options', points: 20, fix: 'Add this header to your server response:\nX-Frame-Options: DENY\n\nIn Netlify, add to netlify.toml:\n[[headers]]\n  for = "/*"\n  [headers.values]\n    X-Frame-Options = "DENY"' },
    { header: 'x-content-type-options', label: 'X-Content-Type-Options', points: 20, fix: 'Add this header to your server response:\nX-Content-Type-Options: nosniff' },
    { header: 'strict-transport-security', label: 'Strict-Transport-Security', points: 20, fix: 'Add this header to enforce HTTPS:\nStrict-Transport-Security: max-age=31536000; includeSubDomains' },
    { header: 'content-security-policy', label: 'Content-Security-Policy', points: 20, fix: 'Add a Content-Security-Policy header. Start with a basic policy:\nContent-Security-Policy: default-src \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: https:' },
    { header: 'referrer-policy', label: 'Referrer-Policy', points: 20, fix: 'Add this header to control referrer information:\nReferrer-Policy: strict-origin-when-cross-origin' },
  ];

  for (const check of checks) {
    if (headers[check.header]) {
      score += check.points;
      findings.push(pass(`${check.label} header present`));
    } else {
      findings.push(fail(`Missing ${check.label} header`));
      recommendations.push(check.fix);
    }
  }

  return { score: Math.min(score, 100), label: 'Security Headers', findings, recommendations };
}

function scoreSpeed(crawlData) {
  const findings = [];
  const recommendations = [];
  const responseTime = crawlData.responseTime || 99999;

  let score;
  if (responseTime <= 500) {
    score = 100;
    findings.push(pass(`Response time: ${responseTime}ms — excellent`));
  } else if (responseTime <= 1000) {
    score = 80;
    findings.push(pass(`Response time: ${responseTime}ms — good`));
  } else if (responseTime <= 2000) {
    score = 50;
    findings.push(fail(`Response time: ${responseTime}ms — moderate`));
    recommendations.push('Aim for <1s response time. Enable CDN caching, compress assets with gzip/brotli, and optimize server-side rendering or switch to static-site generation.');
  } else if (responseTime <= 3000) {
    score = 25;
    findings.push(fail(`Response time: ${responseTime}ms — slow`));
    recommendations.push('Your server response is slow (>2s). Add a CDN (Cloudflare, Fastly), enable caching headers (Cache-Control: public, max-age=31536000), and consider static-site generation.');
  } else {
    score = 0;
    findings.push(fail(`Response time: ${responseTime}ms — very slow`));
    recommendations.push('Response time is critically slow (>3s). Investigate server bottlenecks, add a CDN, enable gzip compression, and consider moving to edge hosting (Netlify, Vercel, Cloudflare Pages).');
  }

  if (crawlData.ssl) {
    findings.push(pass('HTTPS connection verified'));
  } else {
    findings.push(fail('Not served over HTTPS'));
    recommendations.push('Enable HTTPS/SSL on your site. Most hosts offer free certs via Let\'s Encrypt. In nginx:\nserver { listen 443 ssl; ssl_certificate /path/to/cert.pem; }');
  }

  return { score, label: 'Speed & Performance', findings, recommendations };
}

function scoreSemanticStructure(crawlData) {
  const findings = [];
  const recommendations = [];
  let score = 0;
  const html = crawlData.html || {};

  // Title tag (20 pts)
  if (html.title) {
    score += 20;
    findings.push(pass(`Title tag present: "${html.title.substring(0, 60)}${html.title.length > 60 ? '...' : ''}"`));
  } else {
    findings.push(fail('Missing title tag'));
    recommendations.push('Add a <title> tag (50-60 chars) inside <head>:\n<title>Your Page Title — Brief Description</title>');
  }

  // Meta description (20 pts)
  if (html.metaDescription) {
    score += 20;
    findings.push(pass('Meta description present'));
  } else {
    findings.push(fail('Missing meta description'));
    recommendations.push('Add inside <head>:\n<meta name="description" content="A 120-160 character summary of the page content, including key topics and purpose.">');
  }

  // H1 (20 pts)
  if (html.h1 && html.h1.length > 0) {
    if (html.h1.length === 1) {
      score += 20;
      findings.push(pass(`Single H1 tag found: "${html.h1[0].substring(0, 50)}"`));
    } else {
      score += 10;
      findings.push(fail(`${html.h1.length} H1 tags found (should be exactly one)`));
      recommendations.push('Use exactly one <h1> tag per page. Multiple H1s confuse AI models about the page\'s primary topic. Keep only the main heading as <h1> and demote others to <h2>.');
    }
  } else {
    findings.push(fail('Missing H1 tag'));
    recommendations.push('Add a single <h1> tag with the main topic:\n<h1>Your Primary Page Heading</h1>\nThis is the most important heading for AI content understanding.');
  }

  // H2s (15 pts)
  if (html.h2s && html.h2s.length > 0) {
    score += 15;
    findings.push(pass(`${html.h2s.length} H2 tag(s) found — good content structure`));
  } else {
    findings.push(fail('No H2 tags found'));
    recommendations.push('Add <h2> tags to organize your content into sections:\n<h2>Features</h2>\n<h2>Pricing</h2>\n<h2>FAQ</h2>\nSemantic headings help AI models parse and summarize content.');
  }

  // Open Graph tags (15 pts)
  if (html.ogTags && Object.keys(html.ogTags).length > 0) {
    const ogCount = Object.keys(html.ogTags).length;
    score += 15;
    findings.push(pass(`${ogCount} Open Graph tag(s) found`));
  } else {
    findings.push(fail('No Open Graph tags found'));
    recommendations.push('Add Open Graph meta tags inside <head>:\n<meta property="og:title" content="Page Title">\n<meta property="og:description" content="Page description">\n<meta property="og:image" content="https://yoursite.com/og-image.png">\n<meta property="og:url" content="https://yoursite.com">');
  }

  // Canonical URL (10 pts)
  if (html.canonical) {
    score += 10;
    findings.push(pass(`Canonical URL set: ${html.canonical}`));
  } else {
    findings.push(fail('No canonical URL defined'));
    recommendations.push('Add inside <head>:\n<link rel="canonical" href="https://yoursite.com/this-page">\nThis prevents AI models from indexing duplicate content.');
  }

  return { score: Math.min(score, 100), label: 'Semantic Structure', findings, recommendations };
}

function scoreLlmsTxt(crawlData) {
  const findings = [];
  const recommendations = [];
  let score = 0;
  const llms = crawlData.llmsTxt || {};

  if (!llms.exists) {
    findings.push(fail('No llms.txt file found at /llms.txt'));
    recommendations.push('Create a /llms.txt file at your site root. This is the emerging standard for telling AI models about your site. Use the "Generate llms.txt" button to create one, then host it at https://yoursite.com/llms.txt');
    return { score: 0, label: 'llms.txt', findings, recommendations };
  }

  // Exists (30 pts)
  score += 30;
  findings.push(pass('llms.txt file exists'));

  const content = llms.content || '';

  // Has content / not empty (20 pts)
  if (content.trim().length > 50) {
    score += 20;
    findings.push(pass('llms.txt has substantial content'));
  } else if (content.trim().length > 0) {
    score += 10;
    findings.push(fail('llms.txt exists but has minimal content'));
    recommendations.push('Your llms.txt is too short. Add a thorough description of your site, key pages, APIs, and documentation links. Aim for at least 200 characters.');
  } else {
    findings.push(fail('llms.txt is empty'));
    recommendations.push('Your llms.txt file is empty. Add content describing your site, its purpose, key pages, and any API documentation.');
  }

  // Has title/heading section (15 pts)
  if (content.match(/^#\s+.+/m)) {
    score += 15;
    findings.push(pass('Contains title/heading section'));
  } else {
    findings.push(fail('No title/heading section found'));
    recommendations.push('Add a title heading as the first line:\n# Your Site Name');
  }

  // Has description or summary (15 pts)
  if (content.match(/^>\s+.+/m) || content.toLowerCase().includes('description') || content.length > 200) {
    score += 15;
    findings.push(pass('Contains descriptive content'));
  } else {
    findings.push(fail('Lacks descriptive content'));
    recommendations.push('Add a blockquote summary after the title:\n> Your site is a platform that does X for Y users.');
  }

  // Has links/URLs (10 pts)
  if (content.match(/https?:\/\/[^\s]+/)) {
    score += 10;
    findings.push(pass('Contains reference URLs'));
  } else {
    findings.push(fail('No reference URLs found'));
    recommendations.push('Add URLs to key pages using markdown link format:\n- [Documentation](https://yoursite.com/docs): API reference and guides\n- [Blog](https://yoursite.com/blog): Latest updates');
  }

  // Has sections (10 pts)
  const sectionCount = (content.match(/^##\s+/gm) || []).length;
  if (sectionCount >= 2) {
    score += 10;
    findings.push(pass(`Well-structured with ${sectionCount} sections`));
  } else if (sectionCount === 1) {
    score += 5;
    findings.push(fail('Has 1 subsection — could use more structure'));
    recommendations.push('Add more ## sections to organize content:\n## Docs\n## API\n## Blog');
  } else {
    findings.push(fail('No subsections found'));
    recommendations.push('Structure your llms.txt with ## sections:\n## Docs\n- [API Reference](https://yoursite.com/docs/api): Full API docs\n## About\n- [Team](https://yoursite.com/about): Company info');
  }

  return { score: Math.min(score, 100), label: 'llms.txt', findings, recommendations };
}

function scoreRobotsTxt(crawlData) {
  const findings = [];
  const recommendations = [];
  let score = 0;
  const robots = crawlData.robotsTxt || {};

  if (!robots.exists) {
    findings.push(fail('No robots.txt file found'));
    recommendations.push('Create a /robots.txt file at your site root with:\nUser-agent: *\nAllow: /\n\nSitemap: https://yoursite.com/sitemap.xml');
    return { score: 20, label: 'robots.txt', findings, recommendations };
  }

  // Exists (40 pts)
  score += 40;
  findings.push(pass('robots.txt file exists'));

  const content = robots.content || '';

  // Has User-agent directive (20 pts)
  if (content.match(/user-agent:/i)) {
    score += 20;
    findings.push(pass('Contains User-agent directives'));
  } else {
    findings.push(fail('No User-agent directives found'));
    recommendations.push('Add User-agent directives:\nUser-agent: *\nAllow: /');
  }

  // AI crawler blocking analysis (20 pts)
  const aiCrawlers = ['gptbot', 'claude-web', 'claudebot', 'ccbot', 'google-extended', 'anthropic-ai', 'chatgpt-user'];
  const contentLower = content.toLowerCase();
  const blockedCrawlers = aiCrawlers.filter(c => contentLower.includes(c));

  if (blockedCrawlers.length > 0) {
    score += 10;
    findings.push(fail(`Explicitly blocks ${blockedCrawlers.length} AI crawler(s): ${blockedCrawlers.join(', ')}`));
    recommendations.push(`To allow AI crawlers, remove their Disallow blocks from robots.txt or change to Allow:\nUser-agent: ${blockedCrawlers[0]}\nAllow: /`);
  } else {
    score += 20;
    findings.push(pass('No AI crawlers explicitly blocked'));
  }

  // Has Sitemap reference (20 pts)
  if (content.match(/sitemap:/i)) {
    score += 20;
    findings.push(pass('Sitemap reference found'));
  } else {
    findings.push(fail('No Sitemap reference'));
    recommendations.push('Add a Sitemap directive at the end of your robots.txt:\nSitemap: https://yoursite.com/sitemap.xml\n\nThis helps AI crawlers discover all your content.');
  }

  return { score: Math.min(score, 100), label: 'robots.txt', findings, recommendations };
}

export function calculateScore(crawlData) {
  const categories = {
    aiVisibility: scoreAiVisibility(crawlData),
    securityHeaders: scoreSecurityHeaders(crawlData),
    speed: scoreSpeed(crawlData),
    semanticStructure: scoreSemanticStructure(crawlData),
    llmsTxt: scoreLlmsTxt(crawlData),
    robotsTxt: scoreRobotsTxt(crawlData),
  };

  // Weighted overall score
  const weights = {
    aiVisibility: 0.25,
    securityHeaders: 0.15,
    speed: 0.15,
    semanticStructure: 0.20,
    llmsTxt: 0.15,
    robotsTxt: 0.10,
  };

  let overall = 0;
  for (const [key, weight] of Object.entries(weights)) {
    overall += categories[key].score * weight;
  }

  return {
    overall: Math.round(overall),
    categories,
  };
}
