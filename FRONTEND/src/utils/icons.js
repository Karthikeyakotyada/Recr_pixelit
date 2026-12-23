import {
  Globe,
  Code2,
  Palette,
  CalendarCheck,
  Megaphone,
  Layers,
  Sparkles,
  Rocket,
  Users,
  Cpu,
  Award,
  Briefcase,
  Terminal,
  Camera,
  ShieldCheck,
} from 'lucide-react';

const ICON_MAP = {
  Globe,
  Code2,
  Palette,
  CalendarCheck,
  Megaphone,
  Layers,
  Sparkles,
  Rocket,
  Users,
  Cpu,
  Award,
  Briefcase,
  Terminal,
  Camera,
  ShieldCheck,
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export function getDynamicIcon(name, fallback = Sparkles) {
  return ICON_MAP[name] || fallback;
}
