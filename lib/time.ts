const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
export const PROVIDER_TZ = process.env.NEXT_PUBLIC_PROVIDER_TZ ?? "Africa/Lagos";

function fmt(iso: string, o: Intl.DateTimeFormatOptions) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat("en-GB", { ...o, timeZone: PROVIDER_TZ }).format(d);
}

export const fmtTime = (iso: string) => fmt(iso, { hour: "numeric", minute: "2-digit", timeZoneName: "short" });
export const fmtDateTime = (iso: string) =>
  fmt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });

export function fmtDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, d));
}
export const money = (n: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: process.env.NEXT_PUBLIC_CURRENCY || "NGN", maximumFractionDigits: 0 }).format(n);
