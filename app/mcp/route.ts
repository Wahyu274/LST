import { NextRequest, NextResponse } from 'next/server';
import { AGENT_TOOLS, describeTools } from '@/lib/agent/tools';
import {
  MCP_INSTRUCTIONS,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  MCP_SUPPORTED_VERSIONS,
} from '@/lib/agent/mcp';
import { checkRateLimit } from '@/lib/security/rateLimiter';

export const dynamic = 'force-dynamic';

/**
 * Minimal stateless MCP server (Streamable HTTP transport, JSON responses only).
 * Exposes read-only public tools; no sessions, no auth, no write operations.
 */

type JsonRpcRequest = { jsonrpc: '2.0'; id?: string | number | null; method: string; params?: any };

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id',
};

const result = (id: JsonRpcRequest['id'], value: unknown) => ({ jsonrpc: '2.0', id: id ?? null, result: value });
const error = (id: JsonRpcRequest['id'], code: number, message: string) => ({
  jsonrpc: '2.0',
  id: id ?? null,
  error: { code, message },
});

async function handle(msg: JsonRpcRequest) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return error(msg?.id, -32600, 'Invalid Request');
  }
  const isNotification = msg.id === undefined;

  switch (msg.method) {
    case 'initialize': {
      const requested = msg.params?.protocolVersion;
      return result(msg.id, {
        protocolVersion: MCP_SUPPORTED_VERSIONS.includes(requested) ? requested : MCP_PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: MCP_SERVER_INFO,
        instructions: MCP_INSTRUCTIONS,
      });
    }
    case 'ping':
      return result(msg.id, {});
    case 'tools/list':
      return result(msg.id, { tools: describeTools() });
    case 'tools/call': {
      const tool = AGENT_TOOLS.find((t) => t.name === msg.params?.name);
      if (!tool) return error(msg.id, -32602, `Unknown tool: ${msg.params?.name}`);
      try {
        const data = await tool.run(msg.params?.arguments ?? {});
        return result(msg.id, {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
          structuredContent: Array.isArray(data) ? { items: data } : data,
          isError: false,
        });
      } catch (e) {
        console.error('MCP tool error', tool.name, e);
        return result(msg.id, { content: [{ type: 'text', text: 'Tool failed. Please try again later.' }], isError: true });
      }
    }
    default:
      if (isNotification) return null; // e.g. notifications/initialized
      return error(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(req, { limit: 60, windowMs: 60_000, identifier: 'mcp' });
  if (!limit.allowed) {
    return NextResponse.json(error(null, -32000, 'Rate limit exceeded'), {
      status: 429,
      headers: { ...CORS, 'Retry-After': String(limit.retryAfterSec) },
    });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(error(null, -32700, 'Parse error'), { status: 400, headers: CORS });
  }

  const messages = Array.isArray(body) ? body : [body];
  if (messages.length === 0 || messages.length > 20) {
    return NextResponse.json(error(null, -32600, 'Invalid Request'), { status: 400, headers: CORS });
  }

  const responses = (await Promise.all(messages.map((m) => handle(m as JsonRpcRequest)))).filter(Boolean);
  if (responses.length === 0) return new Response(null, { status: 202, headers: CORS });

  return NextResponse.json(Array.isArray(body) ? responses : responses[0], { headers: CORS });
}

// Stateless server: no server-initiated SSE stream and no sessions to terminate.
export async function GET() {
  return new Response('Method Not Allowed', { status: 405, headers: { ...CORS, Allow: 'POST, OPTIONS' } });
}

export async function DELETE() {
  return new Response('Method Not Allowed', { status: 405, headers: { ...CORS, Allow: 'POST, OPTIONS' } });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
