import { NextRequest } from 'next/server';
import { isMarkdownPath, renderMarkdown } from '@/lib/agent/markdown';
import { absoluteUrl } from '@/lib/agent/site';

export const dynamic = 'force-dynamic';

/**
 * Markdown representation of public pages. Reached via the middleware rewrite when a client
 * sends `Accept: text/markdown` to a page URL (content negotiation), or directly with ?path=.
 */
export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') || '/';
  if (!isMarkdownPath(path)) {
    return new Response('Not found\n', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  const body = await renderMarkdown(path);
  return new Response(body, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Location': absoluteUrl(path),
      Link: `<${absoluteUrl(path)}>; rel="canonical"`,
      Vary: 'Accept',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
