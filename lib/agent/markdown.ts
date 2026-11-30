import {
  KEY_PAGES,
  SITE_DESCRIPTION,
  SITE_URL,
  absoluteUrl,
  getCompanyInfo,
  listFaqs,
  listSolutions,
  searchProducts,
} from '@/lib/agent/site';

import type { MarkdownPath } from '@/lib/agent/constants';
export { isMarkdownPath, MARKDOWN_PATHS, type MarkdownPath } from '@/lib/agent/constants';

const oneLine = (s?: string | null) => (s || '').replace(/\s+/g, ' ').trim();

async function contactSection() {
  const c = await getCompanyInfo();
  return [
    '## Kontak',
    '',
    `- Alamat: ${c.address}`,
    `- Telepon/WhatsApp: ${c.phone} (${c.whatsapp})`,
    `- Email: ${c.email}`,
    c.supportEmail && c.supportEmail !== c.email ? `- Support: ${c.supportEmail}` : '',
    `- Formulir konsultasi: ${c.contactPage}`,
    c.sameAs.length ? `- Profil: ${c.sameAs.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

async function solutionsSection() {
  const solutions = await listSolutions();
  if (!solutions.length) return `## Solusi\n\nLihat ${absoluteUrl('/solutions')}`;
  return ['## Solusi', '', ...solutions.map((s) => `- [${s.title}](${absoluteUrl(`/solutions/${s.slug}`)}): ${oneLine(s.tagline)}`)].join('\n');
}

async function productsSection(limit: number) {
  const products = await searchProducts('', limit);
  if (!products.length) return `## Produk\n\nLihat katalog: ${absoluteUrl('/products')}`;
  return [
    '## Produk',
    '',
    ...products.map((p) => `- [${p.name}](${p.url}) — ${p.brand}${p.category ? `, ${p.category}` : ''}${p.summary ? `: ${oneLine(p.summary)}` : ''}`),
    '',
    `Katalog lengkap: ${absoluteUrl('/products')}`,
  ].join('\n');
}

async function faqSection() {
  const faqs = await listFaqs(50);
  if (!faqs.length) return `## FAQ\n\nLihat ${absoluteUrl('/faq')}`;
  return ['## FAQ', '', ...faqs.map((f) => `### ${oneLine(f.question)}\n\n${f.answer.trim()}\n`)].join('\n');
}

function pagesSection() {
  return ['## Halaman', '', ...KEY_PAGES.map((p) => `- [${p.title}](${absoluteUrl(p.path)}): ${p.summary}`)].join('\n');
}

export async function renderMarkdown(path: MarkdownPath): Promise<string> {
  const c = await getCompanyInfo();
  const header = (title: string) => `# ${title}\n\n> ${SITE_DESCRIPTION}\n\nURL: ${absoluteUrl(path)}`;

  switch (path) {
    case '/':
      return [
        header(`${c.name} — ${c.positioning}`),
        `${c.name} adalah mitra teknologi berbasis di Temanggung, Jawa Tengah, yang melayani sekolah, kampus, perusahaan, dan instansi pemerintah: pengadaan perangkat IT, Smart Classroom/IFP, jaringan Fiber Optic & WiFi, CCTV & access control, software kustom/ERP, serta pemeliharaan.`,
        await solutionsSection(),
        await productsSection(8),
        await contactSection(),
        pagesSection(),
      ].join('\n\n');
    case '/solutions':
      return [header('Solusi Teknologi'), await solutionsSection(), await contactSection()].join('\n\n');
    case '/products':
      return [header('Katalog Produk B2B'), await productsSection(50), await contactSection()].join('\n\n');
    case '/faq':
      return [header('Pertanyaan yang Sering Diajukan'), await faqSection(), await contactSection()].join('\n\n');
    case '/contact':
      return [header('Kontak'), await contactSection()].join('\n\n');
  }
}

/** /llms.txt per https://llmstxt.org: H1, blockquote summary, then link sections. */
export async function renderLlmsTxt(): Promise<string> {
  const c = await getCompanyInfo();
  const [solutions, products] = await Promise.all([listSolutions(), searchProducts('', 15)]);

  return [
    `# ${c.name}`,
    `> ${SITE_DESCRIPTION}`,
    [
      `${c.name} (LST) adalah ${c.positioning} berbasis di Temanggung, Jawa Tengah, Indonesia. KBLI: ${c.kbli}.`,
      'Bahasa utama situs: Indonesia. Halaman utama tersedia dalam Markdown dengan header `Accept: text/markdown`.',
      `MCP server (read-only): ${SITE_URL}/mcp — server card: ${SITE_URL}/.well-known/mcp/server-card.json`,
      'Penggunaan konten: search=yes, ai-input=yes, ai-train=no (lihat /robots.txt).',
    ].join('\n'),
    pagesSection().replace('## Halaman', '## Halaman Utama'),
    solutions.length
      ? ['## Solusi', '', ...solutions.map((s) => `- [${s.title}](${absoluteUrl(`/solutions/${s.slug}`)}): ${oneLine(s.tagline)}`)].join('\n')
      : '',
    products.length
      ? ['## Produk Unggulan', '', ...products.map((p) => `- [${p.name}](${p.url}): ${p.brand}${p.category ? `, ${p.category}` : ''}`)].join('\n')
      : '',
    await contactSection(),
    [
      '## Optional',
      '',
      `- [Sitemap](${absoluteUrl('/sitemap.xml')})`,
      `- [Artikel & Insight](${absoluteUrl('/insights')})`,
      `- [Portofolio](${absoluteUrl('/portfolio')})`,
    ].join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n')
    .concat('\n');
}
