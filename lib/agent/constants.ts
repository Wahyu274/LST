/**
 * Canonical public origin. Never derived from the request, so agents and search engines
 * always see the production URL (never localhost or a Hostinger preview host).
 */
export const SITE_URL = 'https://lifesolution.co.id';

export const SITE_NAME = 'CV Life Solution Technology';
export const SITE_DESCRIPTION =
  'Mitra transformasi digital untuk sekolah, kampus, perusahaan, & instansi di Jawa Tengah: Smart Classroom & IFP, pengadaan IT, jaringan Fiber Optic/WiFi, CCTV Enterprise, software kustom, dan AI Learning.';

/** Public pages agents should know about (path, title, one-line summary). */
export const KEY_PAGES: { path: string; title: string; summary: string }[] = [
  { path: '/', title: 'Beranda', summary: 'Ringkasan layanan, produk unggulan, dan portofolio.' },
  { path: '/about', title: 'Tentang Kami', summary: 'Profil perusahaan, visi-misi, legalitas & KBLI.' },
  { path: '/solutions', title: 'Solusi', summary: 'Layanan solusi teknologi untuk pendidikan, korporat, dan pemerintah.' },
  { path: '/products', title: 'Katalog Produk', summary: 'Katalog produk B2B: IFP, laptop, PC, jaringan, CCTV.' },
  { path: '/portfolio', title: 'Portofolio', summary: 'Studi kasus proyek yang telah dikerjakan.' },
  { path: '/insights', title: 'Artikel & Insight', summary: 'Artikel dan panduan teknologi.' },
  { path: '/faq', title: 'FAQ', summary: 'Pertanyaan yang sering diajukan.' },
  { path: '/contact', title: 'Kontak', summary: 'Alamat kantor, WhatsApp, email, dan formulir konsultasi.' },
  { path: '/terms', title: 'Syarat & Ketentuan', summary: 'Syarat penggunaan situs dan layanan.' },
  { path: '/privacy', title: 'Kebijakan Privasi', summary: 'Cara kami mengelola data pribadi.' },
];

export function absoluteUrl(path: string) {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Paths that have a Markdown representation (served on `Accept: text/markdown`). */
export const MARKDOWN_PATHS = ['/', '/solutions', '/products', '/faq', '/contact'] as const;
export type MarkdownPath = (typeof MARKDOWN_PATHS)[number];

export function isMarkdownPath(path: string): path is MarkdownPath {
  return (MARKDOWN_PATHS as readonly string[]).includes(path);
}
