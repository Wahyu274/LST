import { renderLlmsTxt } from '@/lib/agent/markdown';

export const dynamic = 'force-dynamic';

export async function GET() {
  const body = await renderLlmsTxt();
  return new Response(body, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'X-Robots-Tag': 'noindex',
    },
  });
}
