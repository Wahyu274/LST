import { NextResponse } from 'next/server';
import { SITE_NAME, SITE_URL } from '@/lib/agent/constants';
import {
  MCP_ENDPOINT,
  MCP_INSTRUCTIONS,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  MCP_SUPPORTED_VERSIONS,
} from '@/lib/agent/mcp';
import { describeTools } from '@/lib/agent/tools';

/** MCP Server Card (SEP-1649): static discovery metadata for the /mcp endpoint. */
export async function GET() {
  const card = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
    version: '1.0',
    protocolVersion: MCP_PROTOCOL_VERSION,
    supportedProtocolVersions: MCP_SUPPORTED_VERSIONS,
    serverInfo: MCP_SERVER_INFO,
    name: MCP_SERVER_INFO.name,
    title: MCP_SERVER_INFO.title,
    description: `Read-only public information from ${SITE_NAME}: company profile, solutions, product catalog and FAQs.`,
    websiteUrl: SITE_URL,
    iconUrl: `${SITE_URL}/images/favicon.png`,
    instructions: MCP_INSTRUCTIONS,
    endpoint: MCP_ENDPOINT,
    transport: { type: 'streamable-http', endpoint: MCP_ENDPOINT },
    remotes: [{ type: 'streamable-http', url: MCP_ENDPOINT }],
    authentication: { required: false, schemes: [] },
    capabilities: { tools: { listChanged: false } },
    tools: describeTools(),
  };

  return NextResponse.json(card, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
