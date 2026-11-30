import { prisma } from '@/lib/db/prisma';
import { getPublicCompanySettings } from '@/lib/settings';

import { SITE_URL, SITE_DESCRIPTION, absoluteUrl } from './constants';
export * from './constants';

/**
 * Public company settings with a short in-memory cache. Agent endpoints (llms.txt, Markdown, MCP,
 * JSON-LD) read these often and the DB pool is small (connection_limit=1), so avoid repeat queries.
 * Admin edits show up within SETTINGS_TTL_MS.
 */
const SETTINGS_TTL_MS = 60_000;
let settingsCache: { at: number; value: ReturnType<typeof getPublicCompanySettings> } | null = null;
export function getCachedCompanySettings() {
  if (!settingsCache || Date.now() - settingsCache.at > SETTINGS_TTL_MS) {
    settingsCache = { at: Date.now(), value: getPublicCompanySettings() };
  }
  return settingsCache.value;
}

/** Normalize a social handle/URL from settings into an absolute https URL, or null. */
export function normalizeProfileUrl(value?: string | null): string | null {
  const v = (value || '').trim();
  if (!v || v.startsWith('@')) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://${v}`;
}

export async function getSameAsLinks() {
  const s = await getCachedCompanySettings();
  return [s.instagram, s.facebook, s.linkedin, s.youtube, s.tiktok]
    .map(normalizeProfileUrl)
    .filter((u): u is string => Boolean(u));
}

export async function listSolutions() {
  try {
    return await prisma.serviceSolution.findMany({
      where: { deletedAt: null, status: 'PUBLISHED' },
      orderBy: { sortOrder: 'asc' },
      select: { title: true, slug: true, tagline: true },
    });
  } catch (e) {
    console.error('agent: listSolutions failed', e);
    return [];
  }
}

export async function searchProducts(query?: string, limit = 20) {
  const q = (query || '').trim();
  try {
    const products = await prisma.product.findMany({
      where: {
        deletedAt: null,
        status: 'PUBLISHED',
        category: { deletedAt: null, status: 'PUBLISHED' },
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { brand: { contains: q, mode: 'insensitive' } },
                { shortDescription: { contains: q, mode: 'insensitive' } },
                { category: { name: { contains: q, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
      take: Math.min(Math.max(limit, 1), 50),
      include: { category: { select: { name: true } } },
    });
    return products.map((p) => ({
      name: p.name,
      brand: p.brand,
      category: p.category?.name ?? null,
      summary: p.shortDescription || null,
      availability: p.availability,
      price: p.showPrice && p.price ? p.price : null,
      url: absoluteUrl(`/products/${p.slug}`),
    }));
  } catch (e) {
    console.error('agent: searchProducts failed', e);
    return [];
  }
}

export async function listFaqs(limit = 30) {
  try {
    const faqs = await prisma.fAQ.findMany({
      where: { deletedAt: null, status: 'PUBLISHED', isPublished: true },
      orderBy: { sortOrder: 'asc' },
      take: limit,
      select: { question: true, answer: true },
    });
    return faqs;
  } catch (e) {
    console.error('agent: listFaqs failed', e);
    return [];
  }
}

/** Contact details safe to share publicly (no SMTP or other secrets). */
export async function getCompanyInfo() {
  const s = await getCachedCompanySettings();
  return {
    name: s.companyName,
    positioning: s.positioning,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    address: s.address,
    phone: s.phone,
    whatsapp: `https://wa.me/${s.whatsappCS}`,
    email: s.email,
    supportEmail: s.supportEmail,
    kbli: s.kbli,
    sameAs: [s.instagram, s.facebook, s.linkedin, s.youtube, s.tiktok]
      .map(normalizeProfileUrl)
      .filter(Boolean),
    contactPage: absoluteUrl('/contact'),
  };
}
