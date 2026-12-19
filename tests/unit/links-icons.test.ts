import { describe, expect, it } from 'vitest';
import { ICONS, resolveIcon } from '@/lib/icons';
import { isExternalUrl, telHref, whatsappLink } from '@/lib/links';
import { mediaUrl } from '@/lib/media-url';
import { DEFAULT_ABOUT, DEFAULT_HOME, DEFAULT_SETTINGS } from '@/lib/defaults';
import { homeContentSchema, settingsSchemas } from '@/lib/validation/content';

describe('links', () => {
  it('whatsappLink memakai angka saja dan meng-encode pesan', () => {
    expect(whatsappLink('+62 811-8112-8000')).toBe('https://wa.me/6281181128000');
    expect(whatsappLink('6281181128000', 'Halo & salam')).toBe(
      'https://wa.me/6281181128000?text=Halo%20%26%20salam',
    );
    expect(whatsappLink('6281181128000', '   ')).toBe('https://wa.me/6281181128000');
  });
  it('telHref membersihkan spasi dan tanda baca', () => {
    expect(telHref('0811 811 28000')).toBe('tel:081181128000');
    expect(telHref('+62 (811) 811-28000')).toBe('tel:+6281181128000');
  });
  it('isExternalUrl hanya true untuk http(s)', () => {
    expect(isExternalUrl('https://youtu.be/x')).toBe(true);
    expect(isExternalUrl('/#about')).toBe(false);
    expect(isExternalUrl('javascript:alert(1)')).toBe(false);
  });
  it('mediaUrl menormalkan slash awal', () => {
    expect(mediaUrl('2026/12/a.webp')).toBe('/uploads/2026/12/a.webp');
    expect(mediaUrl('/2026/12/a.webp')).toBe('/uploads/2026/12/a.webp');
  });
});

describe('icons', () => {
  it('resolveIcon jatuh ke fallback untuk nama tak dikenal/null', () => {
    expect(resolveIcon('TidakAda', 'Camera')).toBe(ICONS.Camera);
    expect(resolveIcon(null, 'Star')).toBe(ICONS.Star);
    expect(resolveIcon('Gem')).toBe(ICONS.Gem);
  });
  it('semua ikon yang di-seed ada di whitelist', () => {
    for (const name of [
      'Camera',
      'Video',
      'Radio',
      'Plane',
      'BadgeCheck',
      'Lightbulb',
      'ShieldCheck',
      'Handshake',
      'Gem',
      'CalendarDays',
      'FolderOpen',
      'Users',
    ]) {
      expect(name in ICONS, name).toBe(true);
    }
  });
});

describe('defaults & skema', () => {
  it('default valid terhadap skema masing-masing', () => {
    expect(homeContentSchema.safeParse(DEFAULT_HOME).success).toBe(true);
    expect(DEFAULT_ABOUT.highlightYears).toBe('25 years');
    for (const key of Object.keys(settingsSchemas) as Array<keyof typeof settingsSchemas>) {
      expect(settingsSchemas[key].safeParse(DEFAULT_SETTINGS[key]).success, key).toBe(true);
    }
  });
  it('baris home lama (tanpa cta/servicesSubtitle) tetap valid dan diisi default', () => {
    const { cta: _cta, servicesSubtitle: _s, ...legacy } = DEFAULT_HOME;
    void _cta;
    void _s;
    const parsed = homeContentSchema.parse(legacy);
    expect(parsed.cta.heading.length).toBeGreaterThan(0);
    expect(parsed.servicesSubtitle).not.toBe('');
  });
  it('nomor WhatsApp divalidasi format internasional tanpa +', () => {
    expect(
      settingsSchemas.whatsapp.safeParse({ number: '+6281', defaultMessage: '' }).success,
    ).toBe(false);
    expect(
      settingsSchemas.whatsapp.safeParse({ number: '6281181128000', defaultMessage: '' }).success,
    ).toBe(true);
  });
});
