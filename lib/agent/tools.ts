/**
 * Read-only tools exposed to AI agents via the MCP endpoint (/mcp) and, in the browser,
 * via WebMCP (navigator.modelContext). Definitions here are the single source of truth.
 */
export type AgentTool = {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run: (args: Record<string, unknown>) => Promise<unknown>;
};

export const AGENT_TOOLS: AgentTool[] = [
  {
    name: 'get_company_info',
    title: 'Company info',
    description:
      'Get CV Life Solution Technology (LST) company profile and contact details: address, phone/WhatsApp, email, KBLI business codes and social profiles.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    run: async () => (await import('@/lib/agent/site')).getCompanyInfo(),
  },
  {
    name: 'list_solutions',
    title: 'List solutions',
    description:
      'List the technology solutions LST offers (Smart Classroom/IFP, fiber optic & WiFi, CCTV, IT procurement, custom software, etc.) with links.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    run: async () => {
      const { listSolutions, absoluteUrl } = await import('@/lib/agent/site');
      return (await listSolutions()).map((s) => ({
        title: s.title,
        tagline: s.tagline,
        url: absoluteUrl(`/solutions/${s.slug}`),
      }));
    },
  },
  {
    name: 'search_products',
    title: 'Search products',
    description:
      'Search the LST B2B product catalog by keyword (product name, brand or category, e.g. "IFP", "laptop", "CCTV"). Returns matching products with links; prices only where published.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keyword to search for. Empty returns featured products.' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
      },
      additionalProperties: false,
    },
    run: async (args) => {
      const { searchProducts } = await import('@/lib/agent/site');
      return searchProducts(
        typeof args.query === 'string' ? args.query.slice(0, 100) : '',
        Number(args.limit) || 10,
      );
    },
  },
  {
    name: 'list_faqs',
    title: 'List FAQs',
    description: 'Get frequently asked questions and answers about LST services, ordering, warranty and support.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    run: async () => (await import('@/lib/agent/site')).listFaqs(50),
  },
];

/** Tool metadata without the server-side implementation (safe to serialize). */
export function describeTools() {
  return AGENT_TOOLS.map(({ name, title, description, inputSchema }) => ({
    name,
    title,
    description,
    inputSchema,
    annotations: { readOnlyHint: true, openWorldHint: false },
  }));
}
