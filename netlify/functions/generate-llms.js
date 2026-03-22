export default async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Anthropic API key not configured' }), {
      status: 500,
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

  const { crawlData } = body;
  if (!crawlData || !crawlData.url) {
    return new Response(JSON.stringify({ error: 'crawlData with url is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Build a concise summary of the crawled site for the prompt
  const siteInfo = [];
  siteInfo.push(`URL: ${crawlData.url}`);
  if (crawlData.html?.title) siteInfo.push(`Title: ${crawlData.html.title}`);
  if (crawlData.html?.metaDescription) siteInfo.push(`Description: ${crawlData.html.metaDescription}`);
  if (crawlData.html?.h1?.length) siteInfo.push(`H1: ${crawlData.html.h1.join(', ')}`);
  if (crawlData.html?.h2s?.length) siteInfo.push(`H2s: ${crawlData.html.h2s.slice(0, 15).join(', ')}`);
  if (crawlData.html?.ogTags && Object.keys(crawlData.html.ogTags).length) {
    siteInfo.push(`Open Graph: ${JSON.stringify(crawlData.html.ogTags)}`);
  }
  if (crawlData.html?.schemaMarkup?.length) {
    siteInfo.push(`Schema types: ${crawlData.html.schemaMarkup.join(', ')}`);
  }
  if (crawlData.html?.canonical) siteInfo.push(`Canonical: ${crawlData.html.canonical}`);

  const prompt = `You are an expert at creating llms.txt files. Based on the following crawled website data, generate a well-structured llms.txt file following the llms.txt specification.

The llms.txt format is:
- Starts with # Title (H1 with the site/project name)
- A blockquote > with a short summary description
- Sections with ## headings for different content areas
- Markdown links to key pages in format: - [Title](url): Description
- Optional sections like ## Docs, ## API, ## Blog, ## About, etc.

Here is the crawled site data:
${siteInfo.join('\n')}

Generate ONLY the llms.txt content. Make it comprehensive but concise. Infer the site's purpose from the available data and create appropriate sections. Use the actual site URL as the base for any links. Do not include any explanation, just the raw llms.txt content.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Anthropic API error:', errText);
      return new Response(JSON.stringify({ error: 'Failed to generate llms.txt' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const data = await response.json();
    const llmsTxt = data.content?.[0]?.text || '';

    return new Response(JSON.stringify({ llmsTxt }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Generate llms.txt error:', err);
    return new Response(JSON.stringify({ error: `Generation failed: ${err.message}` }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const config = { path: "/api/generate-llms" };
