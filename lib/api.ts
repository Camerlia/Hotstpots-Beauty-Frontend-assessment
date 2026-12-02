import { z } from "zod";
import { bookingSchema, calendarSchema, categorySchema, pageOf, serviceSchema, slotsSchema } from "./schemas";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "https://staging-api.hotspotsbeauty.com";
const OFFSET = process.env.NEXT_PUBLIC_PROVIDER_UTC_OFFSET ?? "+01:00";
const P = "/api/v1/fe/hiring";

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) { super(message); }
  get retryable() { return this.status === 0 || this.status === 429 || this.status >= 500; }
}

function parse(text: string): unknown { try { return JSON.parse(text); } catch { return text; } }
function messageOf(b: unknown): string | undefined {
  if (b && typeof b === "object" && "message" in b) {
    const m = (b as { message: unknown }).message;
    return Array.isArray(m) ? m.join(", ") : String(m);
  }
  return typeof b === "string" && b ? b : undefined;
}


async function request<S extends z.ZodTypeAny>(path: string, schema: S, init: RequestInit = {}, timeout = 15000): Promise<z.infer<S>> {
  const ctrl = new AbortController();
  const outer = init.signal;
  const onAbort = () => ctrl.abort();
  outer?.addEventListener("abort", onAbort);
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(BASE + path, { ...init, signal: ctrl.signal, headers: init.body ? { "Content-Type": "application/json" } : undefined });
    const text = await res.text();
    const body = text ? parse(text) : undefined;
    if (!res.ok) throw new ApiError(res.status, messageOf(body) ?? res.statusText, body);
    const r = schema.safeParse(body);
    if (!r.success) throw new ApiError(0, "Unexpected response from the server");
    return r.data;
  } catch (e) {
    if (e instanceof ApiError || outer?.aborted) throw e;
    throw new ApiError(0, "Network error or timeout");
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener("abort", onAbort);
  }
}
const post = (body: unknown, signal?: AbortSignal): RequestInit => ({ method: "POST", body: JSON.stringify(body), signal });

export type ServiceFilters = { category: string; min: string; max: string; q: string; page: number };


export function listServices(f: ServiceFilters, signal?: AbortSignal) {
  const filters: Record<string, unknown> = {};
  if (f.category) filters.categoryIds = [f.category];
  if (f.min !== "" || f.max !== "")
    filters.price = { ...(f.min !== "" && { min: Number(f.min) }), ...(f.max !== "" && { max: Number(f.max) }) };
  return request(`${P}/services/list`, pageOf(serviceSchema), post({ filters, pagination: { page: f.q ? 1 : f.page, perPage: f.q ? 100 : 12 } }, signal));
}
export const getService = (id: string, signal?: AbortSignal) => request(`${P}/services/${id}`, serviceSchema, { signal });
export const listCategories = (signal?: AbortSignal) =>
  request(`${P}/service-categories/list`, pageOf(categorySchema), post({ filters: {}, pagination: { page: 1, perPage: 50 } }, signal));
export const getCalendar = (providerId: string, serviceId: string, year: number, month: number, signal?: AbortSignal) =>
  request(`${P}/providers/${providerId}/availability-calendar`, calendarSchema, post({ year, month, items: [{ serviceId, quantity: 1 }] }, signal));


function toIso(date: string, t: string) {
  if (/^\d{4}-\d{2}-\d{2}T/.test(t)) return t;
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t.trim());
  if (!m) return t;
  const d = new Date(`${date}T${m[1].padStart(2, "0")}:${m[2]}:${m[3] ?? "00"}${OFFSET}`);
  return isNaN(d.getTime()) ? t : d.toISOString();
}
export async function getSlots(providerId: string, serviceId: string, date: string, signal?: AbortSignal) {
  const r = await request(`${P}/providers/${providerId}/available-slots`, slotsSchema, post({ date, items: [{ serviceId, quantity: 1 }] }, signal));
  return { slots: r.slots.map((s) => ({ start: toIso(date, s.start), end: toIso(date, s.end) })) };
}
export const book = (providerId: string, b: { serviceId: string; idempotencyKey: string; startsAt: string; email: string }) =>
  request(`${P}/providers/${providerId}/bookings`, bookingSchema, post(b), 20000);
