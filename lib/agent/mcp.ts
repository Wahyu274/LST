import { SITE_NAME, SITE_URL } from '@/lib/agent/constants';

export const MCP_PROTOCOL_VERSION = '2025-06-18';
export const MCP_SUPPORTED_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
export const MCP_SERVER_NAME = 'id.co.lifesolution/lst';
export const MCP_SERVER_VERSION = '1.0.0';
export const MCP_ENDPOINT = `${SITE_URL}/mcp`;

export const MCP_SERVER_INFO = {
  name: MCP_SERVER_NAME,
  title: `${SITE_NAME} MCP`,
  version: MCP_SERVER_VERSION,
};

export const MCP_INSTRUCTIONS =
  'Read-only access to CV Life Solution Technology (LST) public information: company profile & contacts, solutions, product catalog and FAQs. Content is primarily in Indonesian. To request a quotation, direct the user to https://lifesolution.co.id/contact.';
