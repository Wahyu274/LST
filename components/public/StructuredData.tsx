import { getCachedCompanySettings, SITE_URL, SITE_DESCRIPTION, absoluteUrl, listSolutions, normalizeProfileUrl } from '@/lib/agent/site';

/**
 * Site-wide JSON-LD (schema.org) graph: the business (Organization + LocalBusiness),
 * the WebSite, and the service catalog. Rendered server-side so agents see it without JS.
 */
export default async function StructuredData() {
  const [s, solutions] = await Promise.all([getCachedCompanySettings(), listSolutions()]);

  const orgId = `${SITE_URL}/#organization`;
  const sameAs = [s.instagram, s.facebook, s.linkedin, s.youtube, s.tiktok]
    .map(normalizeProfileUrl)
    .filter((u): u is string => Boolean(u));
  const postalCode = s.address.match(/\b\d{5}\b/)?.[0];
  const phoneIntl = `+${s.whatsappCS}`;

  const graph = [
    {
      '@type': ['Organization', 'LocalBusiness'],
      '@id': orgId,
      name: s.companyName,
      alternateName: ['Life Solution Technology', 'LST'],
      description: SITE_DESCRIPTION,
      slogan: s.positioning,
      url: SITE_URL,
      logo: absoluteUrl('/images/logo.png'),
      image: absoluteUrl('/images/hero-banner-ifp.jpg'),
      email: s.email,
      telephone: phoneIntl,
      address: {
        '@type': 'PostalAddress',
        streetAddress: s.address,
        ...(postalCode ? { postalCode } : {}),
        addressCountry: 'ID',
      },
      areaServed: { '@type': 'Country', name: 'Indonesia' },
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer service',
          telephone: phoneIntl,
          email: s.email,
          url: absoluteUrl('/contact'),
          availableLanguage: ['id', 'en'],
        },
        {
          '@type': 'ContactPoint',
          contactType: 'technical support',
          email: s.supportEmail,
          availableLanguage: ['id', 'en'],
        },
      ],
      sameAs,
      knowsAbout: [
        'Smart Classroom',
        'Interactive Flat Panel',
        'IT procurement',
        'Fiber optic networking',
        'Enterprise WiFi',
        'CCTV',
        'Access control',
        'Custom software',
        'ERP',
        'AI learning',
      ],
      ...(solutions.length
        ? {
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: 'Solusi Teknologi',
              url: absoluteUrl('/solutions'),
              itemListElement: solutions.map((sol) => ({
                '@type': 'Offer',
                itemOffered: {
                  '@type': 'Service',
                  name: sol.title,
                  description: sol.tagline,
                  url: absoluteUrl(`/solutions/${sol.slug}`),
                  provider: { '@id': orgId },
                },
              })),
            },
          }
        : {}),
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: s.companyName,
      description: SITE_DESCRIPTION,
      inLanguage: 'id-ID',
      publisher: { '@id': orgId },
    },
  ];

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
