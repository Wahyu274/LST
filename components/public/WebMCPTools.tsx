'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

type ToolDescriptor = { name: string; title?: string; description: string; inputSchema: Record<string, unknown> };

type WebMCPTool = ToolDescriptor & {
  execute: (args: Record<string, unknown>) => Promise<{ content: { type: 'text'; text: string }[] }>;
  annotations?: { readOnlyHint?: boolean };
};

type ModelContext = {
  registerTool?: (tool: WebMCPTool) => unknown;
  unregisterTool?: (name: string) => unknown;
  provideContext?: (ctx: { tools: WebMCPTool[] }) => unknown;
};

const PAGES = ['/', '/about', '/solutions', '/products', '/portfolio', '/insights', '/faq', '/contact', '/terms', '/privacy'];

const text = (value: unknown) => ({ content: [{ type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }] });

/** Calls a read-only tool on this site's MCP endpoint so browser and remote agents share one implementation. */
async function callServerTool(name: string, args: Record<string, unknown>) {
  const res = await fetch('/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: 'tools/call', params: { name, arguments: args } }),
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message);
  return json.result;
}

/**
 * Registers the site's tools with in-browser agents via WebMCP (navigator.modelContext).
 * No-op in browsers without WebMCP support.
 */
export default function WebMCPTools({ tools }: { tools: ToolDescriptor[] }) {
  const router = useRouter();

  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!mc) return;

    const webTools: WebMCPTool[] = [
      ...tools.map((t) => ({
        name: t.name,
        title: t.title,
        description: t.description,
        inputSchema: t.inputSchema,
        annotations: { readOnlyHint: true },
        execute: async (args: Record<string, unknown>) => callServerTool(t.name, args ?? {}),
      })),
      {
        name: 'open_page',
        title: 'Open page',
        description: `Navigate this browser tab to a page of the LST website. Allowed paths: ${PAGES.join(', ')}.`,
        inputSchema: {
          type: 'object',
          properties: { path: { type: 'string', enum: PAGES, description: 'Site path to open.' } },
          required: ['path'],
          additionalProperties: false,
        },
        execute: async (args) => {
          const path = String(args?.path ?? '');
          if (!PAGES.includes(path)) return text(`Unknown page: ${path}`);
          router.push(path);
          return text(`Opened ${path}`);
        },
      },
    ];

    const registered: string[] = [];
    try {
      if (typeof mc.registerTool === 'function') {
        for (const tool of webTools) {
          try {
            mc.registerTool(tool);
            registered.push(tool.name);
          } catch (e) {
            console.warn('WebMCP registerTool failed', tool.name, e);
          }
        }
      } else if (typeof mc.provideContext === 'function') {
        mc.provideContext({ tools: webTools });
      }
    } catch (e) {
      console.warn('WebMCP registration failed', e);
    }

    return () => {
      if (typeof mc.unregisterTool === 'function') {
        for (const name of registered) {
          try {
            mc.unregisterTool(name);
          } catch {
            /* ignore */
          }
        }
      }
    };
  }, [tools, router]);

  return null;
}
