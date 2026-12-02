import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export function matchesSearch(haystack: { name: string; provider?: { name?: string }; category?: { name?: string } | null; slug?: string }, q: string) {
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const s = `${haystack.name} ${haystack.provider?.name ?? ""} ${haystack.category?.name ?? ""} ${haystack.slug ?? ""}`.toLowerCase();
  return terms.every((t) => s.includes(t));
}
