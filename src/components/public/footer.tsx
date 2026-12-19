import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { telHref } from '@/lib/links';
import type { SiteSettings } from '@/services/public.service';
import { Brand } from './brand';
import { FacebookIcon, InstagramIcon, TiktokIcon, YoutubeIcon } from './social-icons';

export function Footer({ site }: { site: SiteSettings }) {
  const { contact, social, footer } = site;
  const logo = site.site.logoMediaId ? site.media[site.site.logoMediaId] : null;
  const socials = [
    { label: 'Instagram', url: social.instagram, Icon: InstagramIcon },
    { label: 'Facebook', url: social.facebook, Icon: FacebookIcon },
    { label: 'TikTok', url: social.tiktok, Icon: TiktokIcon },
    { label: 'YouTube', url: social.youtube, Icon: YoutubeIcon },
  ].filter((s) => s.url);

  const items = [
    contact.email && { Icon: Mail, text: contact.email, href: `mailto:${contact.email}` },
    contact.phone && { Icon: Phone, text: contact.phone, href: telHref(contact.phone) },
    contact.websiteUrl && {
      Icon: Globe,
      text: contact.websiteUrl.replace(/^https?:\/\//, ''),
      href: contact.websiteUrl,
    },
    (contact.address || contact.city) && {
      Icon: MapPin,
      text: [contact.address, contact.city].filter(Boolean).join(', '),
      href: contact.mapsUrl || undefined,
    },
  ].filter(Boolean) as Array<{ Icon: typeof Mail; text: string; href?: string }>;

  return (
    <footer className="bg-night border-t border-[#444] text-white">
      <div className="container-site flex flex-col gap-5 py-6 lg:flex-row lg:items-center lg:justify-between">
        <Brand logo={logo} tagline={site.site.tagline} />
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px] text-[#eee] lg:justify-end">
          {items.map(({ Icon, text, href }) => (
            <li key={text} className="flex items-center gap-2">
              <Icon size={16} className="text-brand shrink-0" aria-hidden="true" />
              {href ? (
                <a
                  href={href}
                  className="hover:underline"
                  {...(href.startsWith('http')
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  {text}
                </a>
              ) : (
                <span>{text}</span>
              )}
            </li>
          ))}
          {socials.length > 0 && (
            <li className="flex items-center gap-3">
              {socials.map(({ label, url, Icon }) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="hover:text-brand"
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
            </li>
          )}
        </ul>
      </div>
      <div className="border-t border-[#444]">
        <p className="container-site py-3 text-xs text-[#ccc]">{footer.copyright}</p>
      </div>
    </footer>
  );
}
