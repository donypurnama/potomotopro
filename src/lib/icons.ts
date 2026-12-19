import {
  Aperture,
  Award,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Camera,
  Clapperboard,
  Drone,
  Film,
  Flag,
  FolderOpen,
  Gem,
  Handshake,
  Heart,
  Landmark,
  Lightbulb,
  Plane,
  Radio,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react';

/** Whitelist ikon yang boleh dipilih admin (disimpan sebagai nama string di DB). */
export const ICONS = {
  Aperture,
  Award,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Camera,
  Clapperboard,
  Drone,
  Film,
  Flag,
  FolderOpen,
  Gem,
  Handshake,
  Heart,
  Landmark,
  Lightbulb,
  Plane,
  Radio,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  Video,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function resolveIcon(
  name: string | null | undefined,
  fallback: IconName = 'Star',
): LucideIcon {
  return name && name in ICONS ? ICONS[name as IconName] : ICONS[fallback];
}
