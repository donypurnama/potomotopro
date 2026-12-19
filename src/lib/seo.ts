export type OrgInput = {
  baseUrl: string;
  logoUrl?: string | null;
  contact: { email: string; phone: string; address: string; city: string };
  social: Record<string, string>;
};

/**
 * Structured data Organization. Hanya dibuat bila ada data kontak yang dapat diverifikasi
 * (PRD: jangan mengarang LocalBusiness bila informasi bisnis belum lengkap).
 */
export function buildOrganizationJsonLd(input: OrgInput): Record<string, unknown> | null {
  const { contact } = input;
  if (!contact.email && !contact.phone) return null;
  const base = input.baseUrl.replace(/\/$/, '');
  const sameAs = Object.values(input.social).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'POTOMOTOPRO',
    url: base,
    ...(input.logoUrl && { logo: `${base}${input.logoUrl}` }),
    ...(contact.email && { email: contact.email }),
    ...(contact.phone && { telephone: contact.phone }),
    ...(contact.address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: contact.address,
        addressLocality: contact.city,
      },
    }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

/** `<` di-escape agar string konten tidak bisa menutup tag <script>. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
