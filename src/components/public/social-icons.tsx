// Lucide 1.x tidak lagi menyertakan ikon brand; SVG minimal ditulis sendiri (tanpa dependency).
type P = { className?: string };
const common = { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true } as const;

export const InstagramIcon = ({ className }: P) => (
  <svg {...common} className={className}>
    <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Zm5.2-3.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z" />
  </svg>
);
export const FacebookIcon = ({ className }: P) => (
  <svg {...common} className={className}>
    <path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.9.4-1.7 1.8-1.7h1.6V3.9S15.6 3.6 14.3 3.6c-2.7 0-4.4 1.6-4.4 4.5v2.4H7v3.3h2.9V22h3.6Z" />
  </svg>
);
export const YoutubeIcon = ({ className }: P) => (
  <svg {...common} className={className}>
    <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
  </svg>
);
export const TiktokIcon = ({ className }: P) => (
  <svg {...common} className={className}>
    <path d="M16.6 2h-3.2v13.2a2.7 2.7 0 1 1-2.7-2.7c.3 0 .6 0 .8.1V9.3a6 6 0 1 0 5.1 5.9V8.7a7.2 7.2 0 0 0 4.2 1.4V6.9a4.2 4.2 0 0 1-4.2-4.9Z" />
  </svg>
);
