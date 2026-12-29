import {
  Award, BookOpen, Briefcase, Brush, Bug, Calendar, Camera, ChartColumn, Clock, Cloud, Code, Coffee, Compass, Cpu,
  CreditCard, Database, GraduationCap, Globe, Handshake, Heart, House, Laptop, Layers, LayoutTemplate, Leaf, Lightbulb,
  Lock, Mail, MapPin, MessageCircle, Mic, Monitor, Music, Newspaper, Package, Palette, PenTool, Phone, Puzzle, Rocket,
  Search, Server, ShieldCheck, ShoppingCart, Smartphone, Sparkles, Star, Target, Terminal, TrendingUp, Truck, Users,
  Video, Wrench, Zap, type LucideIcon,
} from "lucide-react";
import type { SocialPlatform } from "@/lib/content/site";
import { BRAND_PATHS } from "./brands";

/** Icons offered in the admin. Keys are stored in content, so rename them with care. */
export const ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles, layout: LayoutTemplate, code: Code, message: MessageCircle, pen: PenTool, brush: Brush,
  palette: Palette, camera: Camera, video: Video, mic: Mic, music: Music, book: BookOpen, news: Newspaper, globe: Globe,
  phone: Smartphone, laptop: Laptop, monitor: Monitor, server: Server, database: Database, cloud: Cloud, chip: Cpu,
  terminal: Terminal, bug: Bug, shield: ShieldCheck, lock: Lock, search: Search, chart: ChartColumn, trend: TrendingUp,
  rocket: Rocket, target: Target, idea: Lightbulb, compass: Compass, map: MapPin, people: Users, handshake: Handshake,
  briefcase: Briefcase, school: GraduationCap, award: Award, heart: Heart, star: Star, calendar: Calendar, clock: Clock,
  mail: Mail, call: Phone, cart: ShoppingCart, card: CreditCard, box: Package, truck: Truck, home: House, leaf: Leaf,
  coffee: Coffee, wrench: Wrench, layers: Layers, puzzle: Puzzle, zap: Zap,
};

export function Icon({ name, size = 28 }: { name: string; size?: number }) {
  const Glyph = ICONS[name];
  return Glyph ? <Glyph size={size} strokeWidth={1.75} aria-hidden="true" /> : null;
}

export const PLATFORM_NAMES: Record<SocialPlatform, string> = {
  github: "GitHub", linkedin: "LinkedIn", x: "X", instagram: "Instagram", facebook: "Facebook", youtube: "YouTube",
  tiktok: "TikTok", telegram: "Telegram", whatsapp: "WhatsApp", threads: "Threads", bluesky: "Bluesky",
  mastodon: "Mastodon", discord: "Discord", dribbble: "Dribbble", behance: "Behance", figma: "Figma",
  codepen: "CodePen", gitlab: "GitLab", stackoverflow: "Stack Overflow", devto: "DEV", medium: "Medium",
  substack: "Substack", spotify: "Spotify", website: "Website",
};

export function BrandIcon({ platform, size = 20 }: { platform: SocialPlatform; size?: number }) {
  const path = BRAND_PATHS[platform];
  if (!path) return <Globe size={size} strokeWidth={1.75} aria-hidden="true" />;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export function Arrow({ out = false }: { out?: boolean }) {
  return (
    <svg className="arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={out ? "M4.5 11.5 11.5 4.5M5.5 4.5h6v6" : "M2.5 8h11M9 3.5 13.5 8 9 12.5"} />
    </svg>
  );
}

export function LockMark({ label }: { label: string }) {
  return (
    <span className="lock-mark">
      <Lock size="0.72em" strokeWidth={2.4} aria-hidden="true" />
      <span className="unseen">{label}</span>
    </span>
  );
}

export function Tick() {
  return (
    <svg className="tick" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="m2.8 8.6 3.4 3.4 7-7.6" />
    </svg>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={17} strokeWidth={1.75} fill={n <= value ? "currentColor" : "none"} aria-hidden="true" />
      ))}
    </span>
  );
}

export function DownloadArrow() {
  return (
    <svg className="arrow" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M9 2.5v9M5 8l4 4 4-4M3 15.5h12" />
    </svg>
  );
}
