export default async (req) => {
  // Only allow POST
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { url } = body;
  if (!url) {
    return new Response(JSON.stringify({ error: 'URL is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Validate URL
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('Invalid protocol');
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid URL. Must be http or https.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const origin = parsedUrl.origin;

  try {
    // Fetch main page and measure response time
    const startTime = Date.now();
    const mainResponse = await fetch(url, {
      headers: {
        'User-Agent': '8bitAI-Scanner/1.0',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });
    const responseTime = Date.now() - startTime;
    const html = await mainResponse.text();

    // Extract response headers
    const headers = {};
    for (const [key, value] of mainResponse.headers.entries()) {
      headers[key.toLowerCase()] = value;
    }

    // Determine SSL
    const ssl = parsedUrl.protocol === 'https:';

    // Fetch robots.txt
    let robotsTxt = { exists: false, content: '' };
    try {
      const robotsRes = await fetch(`${origin}/robots.txt`, {
        headers: { 'User-Agent': '8bitAI-Scanner/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (robotsRes.ok) {
        const contentType = robotsRes.headers.get('content-type') || '';
        const text = await robotsRes.text();
        // Verify it looks like a robots.txt (not an HTML error page)
        if (!contentType.includes('html') && text.length < 50000) {
          robotsTxt = { exists: true, content: text };
        }
      }
    } catch {
      // robots.txt not available
    }

    // Fetch llms.txt
    let llmsTxt = { exists: false, content: '' };
    try {
      const llmsRes = await fetch(`${origin}/llms.txt`, {
        headers: { 'User-Agent': '8bitAI-Scanner/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (llmsRes.ok) {
        const contentType = llmsRes.headers.get('content-type') || '';
        const text = await llmsRes.text();
        if (!contentType.includes('html') && text.length < 100000) {
          llmsTxt = { exists: true, content: text };
        }
      }
    } catch {
      // llms.txt not available
    }

    // Parse HTML
    const parsedHtml = parseHtml(html);

    const crawlData = {
      url,
      responseTime,
      ssl,
      headers,
      robotsTxt,
      llmsTxt,
      html: parsedHtml,
    };

    return new Response(JSON.stringify(crawlData), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err.name === 'TimeoutError'
      ? 'Request timed out — the site took too long to respond'
      : `Failed to crawl: ${err.message}`;

    return new Response(JSON.stringify({ error: message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const config = { path: "/api/crawl" };

/**
 * Parse HTML with regex to extract key SEO/structure data.
 * Intentionally simple — no external HTML parser dependency.
 */
function parseHtml(html) {
  const result = {
    title: null,
    metaDescription: null,
    h1: [],
    h2s: [],
    ogTags: {},
    canonical: null,
    schemaMarkup: [],
  };

  // Title
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) {
    result.title = decodeEntities(titleMatch[1].trim());
  }

  // Meta description
  const metaDescMatch = html.match(/<meta[^>]*name\s*=\s*["']description["'][^>]*content\s*=\s*["']([\s\S]*?)["'][^>]*\/?>/i)
    || html.match(/<meta[^>]*content\s*=\s*["']([\s\S]*?)["'][^>]*name\s*=\s*["']description["'][^>]*\/?>/i);
  if (metaDescMatch) {
    result.metaDescription = decodeEntities(metaDescMatch[1].trim());
  }

  // H1 tags
  const h1Regex = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
  let h1Match;
  while ((h1Match = h1Regex.exec(html)) !== null) {
    const text = stripTags(h1Match[1]).trim();
    if (text) result.h1.push(text);
  }

  // H2 tags
  const h2Regex = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
  let h2Match;
  while ((h2Match = h2Regex.exec(html)) !== null) {
    const text = stripTags(h2Match[1]).trim();
    if (text) result.h2s.push(text);
  }

  // Open Graph tags
  const ogRegex = /<meta[^>]*property\s*=\s*["'](og:[^"']+)["'][^>]*content\s*=\s*["']([^"']*)["'][^>]*\/?>/gi;
  let ogMatch;
  while ((ogMatch = ogRegex.exec(html)) !== null) {
    result.ogTags[ogMatch[1]] = ogMatch[2];
  }
  // Also match reversed attribute order
  const ogRegex2 = /<meta[^>]*content\s*=\s*["']([^"']*)["'][^>]*property\s*=\s*["'](og:[^"']+)["'][^>]*\/?>/gi;
  let ogMatch2;
  while ((ogMatch2 = ogRegex2.exec(html)) !== null) {
    result.ogTags[ogMatch2[2]] = ogMatch2[1];
  }

  // Canonical URL
  const canonicalMatch = html.match(/<link[^>]*rel\s*=\s*["']canonical["'][^>]*href\s*=\s*["']([^"']*)["'][^>]*\/?>/i)
    || html.match(/<link[^>]*href\s*=\s*["']([^"']*)["'][^>]*rel\s*=\s*["']canonical["'][^>]*\/?>/i);
  if (canonicalMatch) {
    result.canonical = canonicalMatch[1];
  }

  // Schema markup (JSON-LD)
  const schemaRegex = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let schemaMatch;
  while ((schemaMatch = schemaRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(schemaMatch[1]);
      result.schemaMarkup.push(parsed['@type'] || 'Unknown');
    } catch {
      result.schemaMarkup.push('Invalid JSON-LD');
    }
  }

  return result;
}

function stripTags(html) {
  return html.replace(/<[^>]*>/g, '');
}

function decodeEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(num));
}
