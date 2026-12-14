import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  const parts = name
    .replace(/^(Prof\.|Dr\.|Ms\.|Mr\.)\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "BC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function generateInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export function formatShortDate(date: Date | string | null | undefined): string {
  if (!date) return "No due date";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "No due date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(d);
}

export function formatFullDate(date: Date | string | null | undefined): string {
  if (!date) return "No due date";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "No due date";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatShortDate(d);
}

export function getTempoMarking(bpm: number): string {
  if (bpm < 56) return "Largo";
  if (bpm < 68) return "Adagio";
  if (bpm < 84) return "Andante";
  if (bpm < 108) return "Moderato";
  if (bpm < 132) return "Allegro";
  if (bpm < 164) return "Vivace";
  return "Presto";
}

export const ASSIGNMENT_TYPE_LABELS: Record<string, string> = {
  PRACTICE_LOG: "Practice Log",
  THEORY_QUIZ: "Theory Quiz",
  ESSAY: "Listening Essay",
  SHORT_ANSWER: "Harmony Study",
};

export const BANNER_THEME_STYLES = {
  indigo: {
    bg: "#26418F",
    deep: "#1B2E66",
    accent: "#C98A2C",
    label: "Conservatory Indigo",
    pillBg: "rgba(38, 65, 143, 0.1)",
    pillText: "#26418F",
  },
  forest: {
    bg: "#245347",
    deep: "#17382F",
    accent: "#E3B05F",
    label: "Chalkboard Forest",
    pillBg: "rgba(36, 83, 71, 0.11)",
    pillText: "#245347",
  },
  burgundy: {
    bg: "#8C2D3B",
    deep: "#5F1B26",
    accent: "#E8BA72",
    label: "Cello Burgundy",
    pillBg: "rgba(140, 45, 59, 0.11)",
    pillText: "#8C2D3B",
  },
  brass: {
    bg: "#9B6820",
    deep: "#6D4612",
    accent: "#FCE3B4",
    label: "Metronome Brass",
    pillBg: "rgba(201, 138, 44, 0.14)",
    pillText: "#8A5B14",
  },
} as const;
