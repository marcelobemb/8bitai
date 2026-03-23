/**
 * 8bitAI Scoring Module
 * Calculates an AI visibility score from crawl data.
 */

const pass = (text) => ({ text, pass: true });
const fail = (text) => ({ text, pass: false });

function rec(title, { meaning, impact, value, code }) {
  return { title, meaning, impact, value, code };
}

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
    recommendations.push(rec('Add an llms.txt file', {
      meaning: 'Your site has no llms.txt file, so AI assistants like ChatGPT, Claude, and Perplexity cannot discover a structured summary of your site.',
      impact: 'AI chatbots will be able to accurately describe your site, link to the right pages, and recommend your products/services when users ask relevant questions.',
      value: 'Sites with llms.txt see up to 2x more AI-referred traffic because AI models can confidently reference accurate information instead of guessing.',
      code: `Create a file called llms.txt at your site root, or use
the "Generate llms.txt" button above to auto-create one.

Upload to: ${crawlData.url.replace(/\/$/, '')}/llms.txt`
    }));
  }

  // Schema markup / structured data (25 pts)
  if (crawlData.html.schemaMarkup && crawlData.html.schemaMarkup.length > 0) {
    score += 25;
    findings.push(pass(`Structured data found (${crawlData.html.schemaMarkup.length} schema block${crawlData.html.schemaMarkup.length > 1 ? 's' : ''})`));
  } else {
    findings.push(fail('No structured data / schema markup found'));
    recommendations.push(rec('Add JSON-LD structured data', {
      meaning: 'Your page has no schema markup, so search engines and AI models cannot parse machine-readable information about your business, products, or content.',
      impact: 'AI models will understand your content type, business details, and relationships between pages — leading to richer, more accurate AI responses about your site.',
      value: 'Structured data drives rich snippets in search results and gives AI models the context to recommend your business for specific queries.',
      code: `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Your Site Name",
  "url": "${crawlData.url}",
  "description": "What your site does",
  "logo": "${crawlData.url.replace(/\/$/, '')}/logo.png"
}
</script>`
    }));
  }

  // Good meta description (25 pts)
  if (crawlData.html.metaDescription && crawlData.html.metaDescription.length > 50) {
    score += 25;
    findings.push(pass('Meta description present and descriptive'));
  } else if (crawlData.html.metaDescription) {
    score += 10;
    findings.push(fail('Meta description present but short (under 50 chars)'));
    recommendations.push(rec('Expand your meta description', {
      meaning: `Your meta description is only ${crawlData.html.metaDescription.length} characters. AI models use this as a primary summary of what your page does.`,
      impact: 'A descriptive meta tag (50-160 chars) gives AI models a concise, accurate summary to use when referencing your site in responses.',
      value: 'Better meta descriptions lead to higher click-through rates from both search results and AI-generated recommendations.',
      code: `<meta name="description" content="A clear 50-160 character
summary of what this page does, who it serves, and
what makes it unique.">`
    }));
  } else {
    findings.push(fail('No meta description — AI models lack page context'));
    recommendations.push(rec('Add a meta description', {
      meaning: 'Your page has no meta description tag. AI models have no concise summary to use when describing your site.',
      impact: 'AI assistants will use your meta description as the primary summary when recommending your site to users.',
      value: 'Pages with good meta descriptions get 5-10% higher click-through rates and more accurate AI-generated summaries.',
      code: `<!-- Add inside your <head> tag -->
<meta name="description" content="A clear 50-160
character summary of what this page does and who
it serves.">`
    }));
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
      recommendations.push(rec(`Unblock ${blockedCrawlers.join(', ')} in robots.txt`, {
        meaning: `Your robots.txt explicitly blocks ${blockedCrawlers.join(' and ')} from crawling your site. These AI services cannot index your content.`,
        impact: `Unblocking these crawlers lets ${blockedCrawlers.length === 1 ? 'this AI service' : 'these AI services'} index your content so they can reference and recommend your site.`,
        value: 'Blocked AI crawlers mean your competitors show up in AI responses instead of you. Each blocked crawler is a missed channel.',
        code: `Change in your robots.txt:

User-agent: ${blockedCrawlers[0]}
Allow: /`
      }));
    } else {
      score += 5;
      findings.push(fail(`robots.txt blocks ${blockedCrawlers.length} AI crawlers: ${blockedCrawlers.join(', ')}`));
      recommendations.push(rec('Unblock AI crawlers in robots.txt', {
        meaning: `Your robots.txt blocks ${blockedCrawlers.length} major AI crawlers. Your site is effectively invisible to most AI assistants.`,
        impact: 'Removing these blocks lets all major AI platforms index and recommend your content.',
        value: 'You are missing out on AI-referred traffic from ChatGPT, Claude, Perplexity, and Google AI. Competitors who allow these crawlers get recommended instead.',
        code: `Remove the Disallow blocks for AI crawlers, or add:

${blockedCrawlers.map(c => `User-agent: ${c}\nAllow: /`).join('\n\n')}`
      }));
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
    {
      header: 'x-frame-options', label: 'X-Frame-Options', points: 20,
      meaning: 'This header prevents your site from being embedded in iframes on other domains, protecting against clickjacking attacks.',
      impact: 'Adds a layer of protection against attackers tricking users into clicking hidden elements on your site.',
      value: 'Security headers build trust with AI systems. Secure sites rank higher in AI recommendations.',
      code: `X-Frame-Options: DENY

In Netlify netlify.toml:
[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"

In nginx:
add_header X-Frame-Options "DENY" always;`
    },
    {
      header: 'x-content-type-options', label: 'X-Content-Type-Options', points: 20,
      meaning: 'Prevents browsers from MIME-sniffing content types, stopping attacks where malicious files are disguised as safe ones.',
      impact: 'Stops browsers from misinterpreting file types, reducing the risk of XSS attacks via uploaded content.',
      value: 'A basic security header that signals your site follows security best practices.',
      code: `X-Content-Type-Options: nosniff

In nginx:
add_header X-Content-Type-Options "nosniff" always;`
    },
    {
      header: 'strict-transport-security', label: 'Strict-Transport-Security (HSTS)', points: 20,
      meaning: 'Forces browsers to always use HTTPS, even if the user types http://. Prevents downgrade attacks and cookie hijacking.',
      impact: 'All connections to your site will be encrypted, protecting user data and preventing man-in-the-middle attacks.',
      value: 'HSTS is a strong trust signal. Sites without it may be flagged as less secure by AI models evaluating trustworthiness.',
      code: `Strict-Transport-Security: max-age=31536000; includeSubDomains

In nginx:
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`
    },
    {
      header: 'content-security-policy', label: 'Content-Security-Policy', points: 20,
      meaning: 'Controls which scripts, styles, and resources can load on your page. The most powerful defense against XSS attacks.',
      impact: 'Prevents unauthorized scripts from running on your site, protecting users from data theft and malware.',
      value: 'CSP is a top-tier security signal. It demonstrates sophisticated security practices that build user and AI trust.',
      code: `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:

Start restrictive and loosen as needed.`
    },
    {
      header: 'referrer-policy', label: 'Referrer-Policy', points: 20,
      meaning: 'Controls how much referrer information is shared when users navigate away from your site.',
      impact: 'Protects user privacy by limiting what URL information is leaked to third-party sites.',
      value: 'Privacy-conscious headers demonstrate respect for user data — a factor in AI trust scoring.',
      code: `Referrer-Policy: strict-origin-when-cross-origin

In nginx:
add_header Referrer-Policy "strict-origin-when-cross-origin" always;`
    },
  ];

  for (const check of checks) {
    if (headers[check.header]) {
      score += check.points;
      findings.push(pass(`${check.label} header present`));
    } else {
      findings.push(fail(`Missing ${check.label} header`));
      recommendations.push(rec(`Add ${check.label} header`, {
        meaning: check.meaning,
        impact: check.impact,
        value: check.value,
        code: check.code,
      }));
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
    recommendations.push(rec('Improve server response time', {
      meaning: `Your server takes ${responseTime}ms to respond. AI crawlers have timeout limits and may skip slow sites.`,
      impact: 'Faster response times mean AI crawlers can index more of your pages in less time, improving coverage.',
      value: 'Every 100ms of improvement increases crawl depth and user satisfaction. Slow sites lose 7% conversions per second of delay.',
      code: `Key optimizations:
1. Enable CDN (Cloudflare, Fastly, or AWS CloudFront)
2. Add caching headers:
   Cache-Control: public, max-age=31536000
3. Enable gzip/brotli compression
4. Consider static-site generation (Next.js, Astro)`
    }));
  } else if (responseTime <= 3000) {
    score = 25;
    findings.push(fail(`Response time: ${responseTime}ms — slow`));
    recommendations.push(rec('Fix critically slow response time', {
      meaning: `At ${responseTime}ms, your server is dangerously slow. AI crawlers may timeout before indexing your content.`,
      impact: 'Reducing response time below 1s ensures AI crawlers can fully index your site and users don\'t bounce.',
      value: 'Sites with >2s response time lose 40% of visitors. AI crawlers may deprioritize or skip slow sites entirely.',
      code: `Immediate actions:
1. Add a CDN (Cloudflare free tier works)
2. Enable server-side caching
3. Optimize database queries
4. Consider edge hosting (Netlify, Vercel, Cloudflare Pages)
5. Enable compression:
   gzip on;
   gzip_types text/plain text/css application/json application/javascript;`
    }));
  } else {
    score = 0;
    findings.push(fail(`Response time: ${responseTime}ms — very slow`));
    recommendations.push(rec('Urgent: Server response critically slow', {
      meaning: `Your server takes over 3 seconds (${responseTime}ms) to respond. This is a critical issue affecting all visitors and crawlers.`,
      impact: 'Bringing response time under 1s will dramatically improve AI crawler coverage and user experience.',
      value: 'At this speed, you are likely losing 50%+ of visitors and AI crawlers may not index your site at all.',
      code: `Emergency fixes:
1. Move to edge hosting (Netlify, Vercel, Cloudflare Pages)
2. Investigate server bottlenecks (slow DB, missing indexes)
3. Add CDN with aggressive caching
4. Switch to static-site generation if possible
5. Enable gzip compression on your server`
    }));
  }

  if (crawlData.ssl) {
    findings.push(pass('HTTPS connection verified'));
  } else {
    findings.push(fail('Not served over HTTPS'));
    recommendations.push(rec('Enable HTTPS/SSL', {
      meaning: 'Your site is served over unencrypted HTTP. All data between users and your server is visible to anyone on the network.',
      impact: 'HTTPS encrypts all traffic, protects user data, and is required for many modern web features.',
      value: 'Google and AI models penalize non-HTTPS sites. Many browsers now show warnings on HTTP sites, driving users away.',
      code: `Most hosts offer free SSL via Let's Encrypt:

In nginx:
server {
  listen 443 ssl;
  ssl_certificate /etc/letsencrypt/live/yourdomain/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/yourdomain/privkey.pem;
}

Or use Cloudflare for free automatic HTTPS.`
    }));
  }

  return { score, label: 'Speed & Performance', findings, recommendations };
}

function scoreSemanticStructure(crawlData) {
  const findings = [];
  const recommendations = [];
  let score = 0;
  const html = crawlData.html || {};

  if (html.title) {
    score += 20;
    findings.push(pass(`Title tag present: "${html.title.substring(0, 60)}${html.title.length > 60 ? '...' : ''}"`));
  } else {
    findings.push(fail('Missing title tag'));
    recommendations.push(rec('Add a title tag', {
      meaning: 'Your page has no <title> tag. This is the primary identifier AI models and search engines use for your page.',
      impact: 'AI assistants will have a clear name for your page and can accurately reference it in conversations.',
      value: 'The title tag is the #1 most important on-page SEO element. Without it, your page is essentially unnamed to AI.',
      code: `<!-- Add inside <head> -->
<title>Your Page Title — Brief Description</title>

Keep it 50-60 characters. Put your primary keyword first.`
    }));
  }

  if (html.metaDescription) {
    score += 20;
    findings.push(pass('Meta description present'));
  } else {
    findings.push(fail('Missing meta description'));
    recommendations.push(rec('Add a meta description', {
      meaning: 'No meta description tag found. AI models and search engines have no author-provided summary of this page.',
      impact: 'Provides a concise summary that AI models use as the primary description when recommending your page.',
      value: 'Meta descriptions directly influence how AI models describe your page. Without one, AI generates its own (often inaccurate) summary.',
      code: `<!-- Add inside <head> -->
<meta name="description" content="A 120-160 character
summary of the page content, including key topics
and purpose.">`
    }));
  }

  if (html.h1 && html.h1.length > 0) {
    if (html.h1.length === 1) {
      score += 20;
      findings.push(pass(`Single H1 tag found: "${html.h1[0].substring(0, 50)}"`));
    } else {
      score += 10;
      findings.push(fail(`${html.h1.length} H1 tags found (should be exactly one)`));
      recommendations.push(rec('Use exactly one H1 tag', {
        meaning: `Your page has ${html.h1.length} H1 tags. Multiple H1s confuse AI models about the page\'s primary topic.`,
        impact: 'A single H1 gives AI a clear, unambiguous understanding of your page\'s main subject.',
        value: 'Pages with a single, clear H1 get better topic classification by AI, leading to more relevant recommendations.',
        code: `Keep only the main heading as <h1>:
<h1>Your Primary Page Heading</h1>

Demote other H1s to <h2> tags.`
      }));
    }
  } else {
    findings.push(fail('Missing H1 tag'));
    recommendations.push(rec('Add an H1 heading', {
      meaning: 'Your page has no H1 tag. AI models use H1 as the primary signal for what the page is about.',
      impact: 'AI models will correctly identify your page\'s main topic and use it as the primary reference.',
      value: 'The H1 is the most important heading for AI content understanding. Missing it means AI may misclassify your page.',
      code: `<h1>Your Primary Page Heading</h1>

Place it as the first heading on the page.
Use only one H1 per page.`
    }));
  }

  if (html.h2s && html.h2s.length > 0) {
    score += 15;
    findings.push(pass(`${html.h2s.length} H2 tag(s) found — good content structure`));
  } else {
    findings.push(fail('No H2 tags found'));
    recommendations.push(rec('Add H2 section headings', {
      meaning: 'Your page has no H2 tags. There is no semantic structure telling AI models how your content is organized.',
      impact: 'H2 headings let AI models parse and summarize individual sections, making your content more useful in AI responses.',
      value: 'Well-structured content with clear sections gets quoted more accurately and more often by AI assistants.',
      code: `<h2>Features</h2>
<p>Your features content...</p>

<h2>Pricing</h2>
<p>Your pricing content...</p>

<h2>FAQ</h2>
<p>Common questions...</p>`
    }));
  }

  if (html.ogTags && Object.keys(html.ogTags).length > 0) {
    const ogCount = Object.keys(html.ogTags).length;
    score += 15;
    findings.push(pass(`${ogCount} Open Graph tag(s) found`));
  } else {
    findings.push(fail('No Open Graph tags found'));
    recommendations.push(rec('Add Open Graph meta tags', {
      meaning: 'Your page has no Open Graph tags. When shared on social media or referenced by AI, there\'s no structured preview data.',
      impact: 'Rich previews on social platforms and more complete data for AI models to reference about your page.',
      value: 'OG tags increase social click-through by 2-3x and give AI models structured metadata beyond basic HTML.',
      code: `<!-- Add inside <head> -->
<meta property="og:title" content="Page Title">
<meta property="og:description" content="Page description">
<meta property="og:image" content="https://yoursite.com/og-image.png">
<meta property="og:url" content="${crawlData.url}">
<meta property="og:type" content="website">`
    }));
  }

  if (html.canonical) {
    score += 10;
    findings.push(pass(`Canonical URL set: ${html.canonical}`));
  } else {
    findings.push(fail('No canonical URL defined'));
    recommendations.push(rec('Set a canonical URL', {
      meaning: 'No canonical URL is defined. If your page is accessible at multiple URLs, AI models may index duplicate versions.',
      impact: 'Tells AI crawlers which URL is the definitive version, preventing duplicate content issues.',
      value: 'Canonical URLs consolidate ranking signals and prevent AI models from splitting their references across duplicate URLs.',
      code: `<!-- Add inside <head> -->
<link rel="canonical" href="${crawlData.url}">`
    }));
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
    recommendations.push(rec('Create an llms.txt file', {
      meaning: 'Your site has no llms.txt file. This is the emerging standard (like robots.txt for search engines) that tells AI models about your site.',
      impact: 'AI assistants will have a structured, authoritative guide to your site — what it does, key pages, APIs, and documentation.',
      value: 'Early adopters of llms.txt are seeing significantly better AI visibility. This is the single highest-impact action you can take.',
      code: `Create a file at ${crawlData.url.replace(/\/$/, '')}/llms.txt

Use the "Generate llms.txt" button above to auto-create one,
or write your own following this format:

# Your Site Name
> A brief description of what your site does.

## Docs
- [API Reference](https://yoursite.com/docs): Full API docs

## About
- [Team](https://yoursite.com/about): Company info`
    }));
    return { score: 0, label: 'llms.txt', findings, recommendations };
  }

  score += 30;
  findings.push(pass('llms.txt file exists'));

  const content = llms.content || '';

  if (content.trim().length > 50) {
    score += 20;
    findings.push(pass('llms.txt has substantial content'));
  } else if (content.trim().length > 0) {
    score += 10;
    findings.push(fail('llms.txt exists but has minimal content'));
    recommendations.push(rec('Expand your llms.txt content', {
      meaning: 'Your llms.txt is too short to be useful. AI models need enough context to accurately describe your site.',
      impact: 'A comprehensive llms.txt gives AI a complete picture of your site, leading to more accurate and frequent references.',
      value: 'Detailed llms.txt files lead to richer, more accurate AI responses about your site.',
      code: `Expand your llms.txt to include:
- A thorough site description (2-3 sentences)
- Key pages with descriptions
- API documentation links
- Blog or content section links
Aim for at least 200 characters.`
    }));
  } else {
    findings.push(fail('llms.txt is empty'));
    recommendations.push(rec('Add content to your llms.txt', {
      meaning: 'Your llms.txt file exists but is empty. AI models find the file but get no useful information.',
      impact: 'Adding content will let AI models accurately understand and recommend your site.',
      value: 'An empty llms.txt is a wasted opportunity. Even a basic description dramatically improves AI visibility.',
      code: `Add content to your llms.txt:

# Your Site Name
> What your site does in one sentence.

## Docs
- [Main Page](${crawlData.url}): Description`
    }));
  }

  if (content.match(/^#\s+.+/m)) {
    score += 15;
    findings.push(pass('Contains title/heading section'));
  } else {
    findings.push(fail('No title/heading section found'));
    recommendations.push(rec('Add a title heading to llms.txt', {
      meaning: 'Your llms.txt lacks a title heading. AI models expect the first line to identify your site.',
      impact: 'A clear title helps AI models correctly identify and name your site in responses.',
      value: 'The title is the first thing AI reads — it sets the context for everything that follows.',
      code: `Add as the first line:
# Your Site Name`
    }));
  }

  if (content.match(/^>\s+.+/m) || content.toLowerCase().includes('description') || content.length > 200) {
    score += 15;
    findings.push(pass('Contains descriptive content'));
  } else {
    findings.push(fail('Lacks descriptive content'));
    recommendations.push(rec('Add a description to llms.txt', {
      meaning: 'Your llms.txt has no summary description. AI models need a concise overview of your site\'s purpose.',
      impact: 'A blockquote summary gives AI models a one-line description they can use directly in responses.',
      value: 'This summary becomes the default way AI describes your site. Control the narrative.',
      code: `Add after the title:
> Your site is a platform that does X for Y users.`
    }));
  }

  if (content.match(/https?:\/\/[^\s]+/)) {
    score += 10;
    findings.push(pass('Contains reference URLs'));
  } else {
    findings.push(fail('No reference URLs found'));
    recommendations.push(rec('Add URLs to your llms.txt', {
      meaning: 'Your llms.txt has no links. AI models can\'t direct users to specific pages on your site.',
      impact: 'Links in llms.txt let AI models reference specific pages when answering user questions.',
      value: 'Direct links in AI responses drive qualified traffic to your most important pages.',
      code: `Add links in markdown format:
- [Documentation](${crawlData.url}docs): API reference
- [Blog](${crawlData.url}blog): Latest updates`
    }));
  }

  const sectionCount = (content.match(/^##\s+/gm) || []).length;
  if (sectionCount >= 2) {
    score += 10;
    findings.push(pass(`Well-structured with ${sectionCount} sections`));
  } else if (sectionCount === 1) {
    score += 5;
    findings.push(fail('Has 1 subsection — could use more structure'));
    recommendations.push(rec('Add more sections to llms.txt', {
      meaning: 'Your llms.txt only has one section. More sections help AI models find relevant information faster.',
      impact: 'Multiple sections let AI models jump to the most relevant part of your site description for each query.',
      value: 'Well-organized llms.txt files get parsed more accurately, leading to better AI recommendations.',
      code: `Add more ## sections:
## Docs
## API
## Blog
## About`
    }));
  } else {
    findings.push(fail('No subsections found'));
    recommendations.push(rec('Structure llms.txt with sections', {
      meaning: 'Your llms.txt has no ## sections. It reads as unstructured text that\'s harder for AI models to parse.',
      impact: 'Sections create a navigable structure that AI models can use to find and reference specific content areas.',
      value: 'Structured content is indexed more accurately. Each section becomes a potential entry point for AI references.',
      code: `Structure with ## sections:
## Docs
- [API Reference](${crawlData.url}docs/api): Full API docs

## About
- [Team](${crawlData.url}about): Company info`
    }));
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
    recommendations.push(rec('Create a robots.txt file', {
      meaning: 'Your site has no robots.txt. While all crawlers are allowed by default, you miss the chance to provide a sitemap and explicit directives.',
      impact: 'A well-configured robots.txt helps all crawlers (search engines and AI) discover your full site structure.',
      value: 'robots.txt with a sitemap reference helps crawlers find pages they might otherwise miss, improving coverage.',
      code: `Create a file at your site root:

User-agent: *
Allow: /

Sitemap: ${crawlData.url.replace(/\/$/, '')}/sitemap.xml`
    }));
    return { score: 20, label: 'robots.txt', findings, recommendations };
  }

  score += 40;
  findings.push(pass('robots.txt file exists'));

  const content = robots.content || '';

  if (content.match(/user-agent:/i)) {
    score += 20;
    findings.push(pass('Contains User-agent directives'));
  } else {
    findings.push(fail('No User-agent directives found'));
    recommendations.push(rec('Add User-agent directives', {
      meaning: 'Your robots.txt exists but has no User-agent rules. Crawlers have no explicit instructions.',
      impact: 'Explicit directives ensure crawlers behave exactly as you intend on your site.',
      value: 'Clear crawler directives prevent unwanted crawling patterns and ensure AI bots index the right content.',
      code: `User-agent: *
Allow: /`
    }));
  }

  const aiCrawlers = ['gptbot', 'claude-web', 'claudebot', 'ccbot', 'google-extended', 'anthropic-ai', 'chatgpt-user'];
  const contentLower = content.toLowerCase();
  const blockedCrawlers = aiCrawlers.filter(c => contentLower.includes(c));

  if (blockedCrawlers.length > 0) {
    score += 10;
    findings.push(fail(`Explicitly blocks ${blockedCrawlers.length} AI crawler(s): ${blockedCrawlers.join(', ')}`));
    recommendations.push(rec('Allow blocked AI crawlers', {
      meaning: `Your robots.txt blocks ${blockedCrawlers.join(', ')}. These AI services cannot crawl or index your content.`,
      impact: 'Allowing these crawlers lets their AI models index and recommend your site to users.',
      value: `Each blocked crawler represents a major AI platform where your competitors appear instead of you.`,
      code: `Change Disallow to Allow for AI crawlers:

${blockedCrawlers.map(c => `User-agent: ${c}\nAllow: /`).join('\n\n')}`
    }));
  } else {
    score += 20;
    findings.push(pass('No AI crawlers explicitly blocked'));
  }

  if (content.match(/sitemap:/i)) {
    score += 20;
    findings.push(pass('Sitemap reference found'));
  } else {
    findings.push(fail('No Sitemap reference'));
    recommendations.push(rec('Add a Sitemap reference', {
      meaning: 'Your robots.txt has no Sitemap directive. AI crawlers rely on sitemaps to discover all your pages.',
      impact: 'A sitemap reference ensures crawlers can find every page on your site, not just those linked from the homepage.',
      value: 'Sites with sitemaps in robots.txt get more complete crawl coverage, meaning more pages appear in AI responses.',
      code: `Add at the end of your robots.txt:

Sitemap: ${crawlData.url.replace(/\/$/, '')}/sitemap.xml`
    }));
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
