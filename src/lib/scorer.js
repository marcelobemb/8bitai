/**
 * 8bitAI Scoring Module
 * Calculates an AI visibility score from crawl data.
 */

function scoreAiVisibility(crawlData) {
  const findings = [];
  let score = 0;
  const maxScore = 100;

  // llms.txt exists (25 pts)
  if (crawlData.llmsTxt.exists) {
    score += 25;
    findings.push('llms.txt file found — AI agents can discover site context');
  } else {
    findings.push('No llms.txt file — AI agents have no structured site summary');
  }

  // Schema markup / structured data (25 pts)
  if (crawlData.html.schemaMarkup && crawlData.html.schemaMarkup.length > 0) {
    score += 25;
    findings.push(`Structured data found (${crawlData.html.schemaMarkup.length} schema block${crawlData.html.schemaMarkup.length > 1 ? 's' : ''})`);
  } else {
    findings.push('No structured data / schema markup found');
  }

  // Good meta description (25 pts)
  if (crawlData.html.metaDescription && crawlData.html.metaDescription.length > 50) {
    score += 25;
    findings.push('Meta description present and descriptive');
  } else if (crawlData.html.metaDescription) {
    score += 10;
    findings.push('Meta description present but short (under 50 chars)');
  } else {
    findings.push('No meta description — AI models lack page context');
  }

  // Robots.txt allows AI crawlers (25 pts)
  if (crawlData.robotsTxt.exists) {
    const content = (crawlData.robotsTxt.content || '').toLowerCase();
    const aiCrawlers = ['gptbot', 'claude-web', 'claudebot', 'ccbot', 'google-extended', 'anthropic-ai', 'chatgpt-user'];
    const blockedCrawlers = aiCrawlers.filter(c => content.includes(c.toLowerCase()));

    if (blockedCrawlers.length === 0) {
      score += 25;
      findings.push('robots.txt does not block known AI crawlers');
    } else if (blockedCrawlers.length <= 2) {
      score += 15;
      findings.push(`robots.txt blocks ${blockedCrawlers.length} AI crawler(s): ${blockedCrawlers.join(', ')}`);
    } else {
      score += 5;
      findings.push(`robots.txt blocks ${blockedCrawlers.length} AI crawlers: ${blockedCrawlers.join(', ')}`);
    }
  } else {
    // No robots.txt means nothing is blocked
    score += 25;
    findings.push('No robots.txt — all crawlers allowed by default');
  }

  return { score: Math.min(score, maxScore), label: 'AI Visibility', findings };
}

function scoreSecurityHeaders(crawlData) {
  const findings = [];
  let score = 0;
  const headers = crawlData.headers || {};

  const checks = [
    { header: 'x-frame-options', label: 'X-Frame-Options', points: 20 },
    { header: 'x-content-type-options', label: 'X-Content-Type-Options', points: 20 },
    { header: 'strict-transport-security', label: 'Strict-Transport-Security', points: 20 },
    { header: 'content-security-policy', label: 'Content-Security-Policy', points: 20 },
    { header: 'referrer-policy', label: 'Referrer-Policy', points: 20 },
  ];

  for (const check of checks) {
    if (headers[check.header]) {
      score += check.points;
      findings.push(`${check.label} header present`);
    } else {
      findings.push(`Missing ${check.label} header`);
    }
  }

  return { score: Math.min(score, 100), label: 'Security Headers', findings };
}

function scoreSpeed(crawlData) {
  const findings = [];
  const responseTime = crawlData.responseTime || 99999;

  let score;
  if (responseTime <= 500) {
    score = 100;
    findings.push(`Response time: ${responseTime}ms — excellent`);
  } else if (responseTime <= 1000) {
    score = 80;
    findings.push(`Response time: ${responseTime}ms — good`);
  } else if (responseTime <= 2000) {
    score = 50;
    findings.push(`Response time: ${responseTime}ms — moderate`);
  } else if (responseTime <= 3000) {
    score = 25;
    findings.push(`Response time: ${responseTime}ms — slow`);
  } else {
    score = 0;
    findings.push(`Response time: ${responseTime}ms — very slow`);
  }

  if (crawlData.ssl) {
    findings.push('HTTPS connection verified');
  } else {
    findings.push('Not served over HTTPS');
  }

  return { score, label: 'Speed & Performance', findings };
}

function scoreSemanticStructure(crawlData) {
  const findings = [];
  let score = 0;
  const html = crawlData.html || {};

  // Title tag (20 pts)
  if (html.title) {
    score += 20;
    findings.push(`Title tag present: "${html.title.substring(0, 60)}${html.title.length > 60 ? '...' : ''}"`);
  } else {
    findings.push('Missing title tag');
  }

  // Meta description (20 pts)
  if (html.metaDescription) {
    score += 20;
    findings.push('Meta description present');
  } else {
    findings.push('Missing meta description');
  }

  // H1 (20 pts)
  if (html.h1 && html.h1.length > 0) {
    score += 20;
    if (html.h1.length === 1) {
      findings.push(`Single H1 tag found: "${html.h1[0].substring(0, 50)}"`);
    } else {
      findings.push(`${html.h1.length} H1 tags found (ideally use only one)`);
    }
  } else {
    findings.push('Missing H1 tag');
  }

  // H2s (15 pts)
  if (html.h2s && html.h2s.length > 0) {
    score += 15;
    findings.push(`${html.h2s.length} H2 tag(s) found — good content structure`);
  } else {
    findings.push('No H2 tags found');
  }

  // Open Graph tags (15 pts)
  if (html.ogTags && Object.keys(html.ogTags).length > 0) {
    const ogCount = Object.keys(html.ogTags).length;
    score += 15;
    findings.push(`${ogCount} Open Graph tag(s) found`);
  } else {
    findings.push('No Open Graph tags found');
  }

  // Canonical URL (10 pts)
  if (html.canonical) {
    score += 10;
    findings.push(`Canonical URL set: ${html.canonical}`);
  } else {
    findings.push('No canonical URL defined');
  }

  return { score: Math.min(score, 100), label: 'Semantic Structure', findings };
}

function scoreLlmsTxt(crawlData) {
  const findings = [];
  let score = 0;
  const llms = crawlData.llmsTxt || {};

  if (!llms.exists) {
    findings.push('No llms.txt file found at /llms.txt');
    return { score: 0, label: 'llms.txt', findings };
  }

  // Exists (30 pts)
  score += 30;
  findings.push('llms.txt file exists');

  const content = llms.content || '';

  // Has content / not empty (20 pts)
  if (content.trim().length > 50) {
    score += 20;
    findings.push('llms.txt has substantial content');
  } else if (content.trim().length > 0) {
    score += 10;
    findings.push('llms.txt exists but has minimal content');
  } else {
    findings.push('llms.txt is empty');
  }

  // Has title/heading section (15 pts)
  if (content.match(/^#\s+.+/m)) {
    score += 15;
    findings.push('Contains title/heading section');
  } else {
    findings.push('No title/heading section found');
  }

  // Has description or summary (15 pts)
  if (content.match(/^>\s+.+/m) || content.toLowerCase().includes('description') || content.length > 200) {
    score += 15;
    findings.push('Contains descriptive content');
  } else {
    findings.push('Lacks descriptive content');
  }

  // Has links/URLs (10 pts)
  if (content.match(/https?:\/\/[^\s]+/)) {
    score += 10;
    findings.push('Contains reference URLs');
  } else {
    findings.push('No reference URLs found');
  }

  // Has sections (10 pts)
  const sectionCount = (content.match(/^##\s+/gm) || []).length;
  if (sectionCount >= 2) {
    score += 10;
    findings.push(`Well-structured with ${sectionCount} sections`);
  } else if (sectionCount === 1) {
    score += 5;
    findings.push('Has 1 subsection — could use more structure');
  } else {
    findings.push('No subsections found — consider adding structure');
  }

  return { score: Math.min(score, 100), label: 'llms.txt', findings };
}

function scoreRobotsTxt(crawlData) {
  const findings = [];
  let score = 0;
  const robots = crawlData.robotsTxt || {};

  if (!robots.exists) {
    findings.push('No robots.txt file found');
    return { score: 20, label: 'robots.txt', findings };
  }

  // Exists (40 pts)
  score += 40;
  findings.push('robots.txt file exists');

  const content = robots.content || '';

  // Has User-agent directive (20 pts)
  if (content.match(/user-agent:/i)) {
    score += 20;
    findings.push('Contains User-agent directives');
  } else {
    findings.push('No User-agent directives found');
  }

  // AI crawler blocking analysis (20 pts — scored as a feature, not a penalty)
  const aiCrawlers = ['gptbot', 'claude-web', 'claudebot', 'ccbot', 'google-extended', 'anthropic-ai', 'chatgpt-user'];
  const contentLower = content.toLowerCase();
  const blockedCrawlers = aiCrawlers.filter(c => contentLower.includes(c));

  if (blockedCrawlers.length > 0) {
    score += 10;
    findings.push(`Explicitly manages ${blockedCrawlers.length} AI crawler(s): ${blockedCrawlers.join(', ')}`);
  } else {
    score += 20;
    findings.push('No AI crawlers explicitly blocked');
  }

  // Has Sitemap reference (20 pts)
  if (content.match(/sitemap:/i)) {
    score += 20;
    findings.push('Sitemap reference found');
  } else {
    findings.push('No Sitemap reference — consider adding one');
  }

  return { score: Math.min(score, 100), label: 'robots.txt', findings };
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
