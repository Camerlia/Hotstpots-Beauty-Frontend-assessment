"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, book } from "@/lib/api";
import { useCalendar, useSlots } from "@/lib/hooks";
import { bookingFormSchema, type Service } from "@/lib/schemas";
import { PROVIDER_TZ, fmtDateTime, fmtDay, fmtTime, ymd } from "@/lib/time";
import { cn } from "@/lib/utils";

const note = "rounded-xl px-3 py-2 text-sm";

export default function BookingPanel({ service }: { service: Service }) {
  const router = useRouter();
  const pid = service.provider.id;
  const now = useMemo(() => new Date(), []);
  const today = ymd(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const [cur, setCur] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [errs, setErrs] = useState<{ email?: string; slot?: string }>({});
  const uncertain = useRef(false);
  const grid = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  const prevMonthRef = useRef<HTMLButtonElement>(null);
  const nextMonthRef = useRef<HTMLButtonElement>(null);

  const cal = useCalendar(pid, service.id, cur.y, cur.m);
  const slots = useSlots(pid, service.id, date);
  const days = useMemo(() => Object.fromEntries((cal.data?.calendar ?? []).map((d) => [d.date, d.status])), [cal.data]);
  const isOpen = (d: string) => days[d] === "available" && d >= today;
  const nextOpen = Object.keys(days).sort().find((d) => isOpen(d) && d > (date ?? today));

  const mutation = useMutation({
    mutationFn: (v: { key: string; startsAt: string; email: string }) =>
      book(pid, { serviceId: service.id, idempotencyKey: v.key, startsAt: v.startsAt, email: v.email }),
    retry: (count, err) => { const again = err instanceof ApiError && err.retryable && count < 3; if (again) uncertain.current = true; return again; },
    retryDelay: (attempt) => 800 * (attempt + 1),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: ["slots", pid, service.id] });
      const key = ["slots", pid, service.id, date] as const;
      const prev = qc.getQueryData<{ slots: { start: string; end: string }[] }>(key);
      if (prev) qc.setQueryData(key, { slots: prev.slots.filter((s) => s.start !== v.startsAt) });
      return { prev };
    },
    onSuccess: (b, v) => {
      try { sessionStorage.setItem("hsb:last-booking", JSON.stringify({ booking: b, email: v.email, service: { name: service.name, provider: service.provider.name, price: service.price, image: service.imageUrls[0] } })); } catch {}
      router.push("/booking/confirmation");
    },
    onError: (err, _v, ctx) => {
      if (!(err instanceof ApiError && err.status === 409) && ctx?.prev)
        qc.setQueryData(["slots", pid, service.id, date] as const, ctx.prev);
      if (err instanceof ApiError && err.status === 409) slots.refetch();
    },
  });

  const busy = mutation.isPending;
  const confirming = busy && mutation.failureCount > 0;
  const err = mutation.error instanceof ApiError ? mutation.error : null;
  const is409 = err?.status === 409;
  const ambiguous = is409 && (uncertain.current || /idempot/i.test(err?.message ?? ""));
  const conflict = is409 && !ambiguous;
  const unsure = !!err && err.retryable;
  const rejected = !!err && !is409 && !err.retryable;

  useEffect(() => {
    if (slot && !busy && slots.data && !slots.data.slots.some((s) => s.start === slot)) setSlot(null);
  }, [slots.data, slot, busy]);

  function resetAttempt() { mutation.reset(); uncertain.current = false; }

  const pickDate = (d: string) => { if (!isOpen(d)) return; setDate(d); setSlot(null); resetAttempt(); };
  const pickSlot = (s: string) => { setSlot(s); setErrs((e) => ({ ...e, slot: undefined })); resetAttempt(); };

  const moveMonth = (n: number) => {
    setCur((c) => { const d = new Date(c.y, c.m - 1 + n, 1); return { y: d.getFullYear(), m: d.getMonth() + 1 }; });
    requestAnimationFrame(() => {
      grid.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
    });
  };

  function keyFor() {
    const k = `hsb:key:${service.id}|${slot}|${email.trim().toLowerCase()}`;
    try { let v = sessionStorage.getItem(k); if (!v) { v = crypto.randomUUID(); sessionStorage.setItem(k, v); } return v; } catch { return crypto.randomUUID(); }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const r = bookingFormSchema.safeParse({ email, startsAt: slot ?? "" });
    if (!r.success) { const f = r.error.flatten().fieldErrors; return setErrs({ email: f.email?.[0], slot: f.startsAt?.[0] }); }
    setErrs({});
    mutation.mutate({ key: keyFor(), startsAt: r.data.startsAt, email: r.data.email });
  }

  const daysInMonth = new Date(cur.y, cur.m, 0).getDate();
  const lead = new Date(cur.y, cur.m - 1, 1).getDay();
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(cur.y, cur.m - 1, 1));
  const weekdays = [...Array(7)].map((_, i) => new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(new Date(2023, 0, 1 + i)));
  const monthKey = `${cur.y}-${String(cur.m).padStart(2, "0")}`;
  const firstOpen = [...Array(daysInMonth)].findIndex((_, i) => isOpen(ymd(cur.y, cur.m, i + 1)));
  const tabDate = date?.startsWith(monthKey) ? date : ymd(cur.y, cur.m, 1 + Math.max(0, firstOpen));
  const isCurrentMonth = cur.y === now.getFullYear() && cur.m === now.getMonth() + 1;

  function onGridKey(e: React.KeyboardEvent) {
    const from = (e.target as HTMLElement).dataset.date;
    if (!from) return;
    const [y, m, d] = from.split("-").map(Number);
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    if (step !== undefined) {
      e.preventDefault();
      const t = new Date(y, m - 1, d + step);
      grid.current?.querySelector<HTMLElement>(`[data-date="${ymd(t.getFullYear(), t.getMonth() + 1, t.getDate())}"]`)?.focus();
      return;
    }
    if (e.key === "Home") { e.preventDefault(); const t = new Date(y, m - 1, d - new Date(y, m - 1, d).getDay()); grid.current?.querySelector<HTMLElement>(`[data-date="${ymd(t.getFullYear(), t.getMonth() + 1, t.getDate())}"]`)?.focus(); return; }
    if (e.key === "End") { e.preventDefault(); const t = new Date(y, m - 1, d + (6 - new Date(y, m - 1, d).getDay())); grid.current?.querySelector<HTMLElement>(`[data-date="${ymd(t.getFullYear(), t.getMonth() + 1, t.getDate())}"]`)?.focus(); return; }
    if (e.key === "PageUp" && !isCurrentMonth) { e.preventDefault(); moveMonth(-1); }
    if (e.key === "PageDown") { e.preventDefault(); moveMonth(1); }
  }

  return (
    <section aria-labelledby="book-h" className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <h2 id="book-h" className="font-display text-2xl font-bold">Book your appointment</h2>
      <p className="mt-1 text-sm text-muted">Times are shown in {PROVIDER_TZ}.</p>

      <div className="mt-5 flex items-center justify-between">
        <Button ref={prevMonthRef} variant="ghost" size="icon" onClick={() => moveMonth(-1)} disabled={isCurrentMonth} aria-label="Previous month" className="h-11 w-11">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <h3 aria-live="polite" aria-atomic="true" className="font-semibold">{monthLabel}</h3>
        <Button ref={nextMonthRef} variant="ghost" size="icon" onClick={() => moveMonth(1)} aria-label="Next month" className="h-11 w-11">
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {cal.isError && (
        <p role="alert" className={cn(note, "mb-2 bg-brand-soft")}>
          Availability couldn't load.{" "}
          <button className="font-semibold text-brand underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand rounded" onClick={() => cal.refetch()}>Try again</button>
        </p>
      )}

      <div
        ref={grid}
        role="group"
        aria-label={monthLabel}
        aria-busy={cal.isFetching}
        onKeyDown={onGridKey}
        className={cn("mt-3 grid grid-cols-7 gap-1 text-center", cal.isFetching && "opacity-60")}
      >
        {weekdays.map((w) => (
          <div key={w} aria-hidden="true" className="py-1 text-xs text-muted">{w}</div>
        ))}
        {[...Array(lead)].map((_, i) => <div key={`l${i}`} aria-hidden="true" />)}
        {[...Array(daysInMonth)].map((_, i) => {
          const d = ymd(cur.y, cur.m, i + 1);
          const open = isOpen(d);
          const selected = date === d;
          return (
            <button
              key={d}
              type="button"
              data-date={d}
              aria-pressed={selected}
              aria-disabled={!open}
              tabIndex={d === tabDate ? 0 : -1}
              aria-label={`${fmtDay(d)}${open ? "" : cal.isFetching ? ", loading" : ", unavailable"}`}
              onClick={() => pickDate(d)}
              className={cn(
                "mx-auto grid h-11 w-11 place-items-center rounded-full text-sm outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand",
                selected ? "bg-brand font-semibold text-white"
                  : open ? "hover:bg-brand-soft"
                  : "cursor-not-allowed text-muted line-through"
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      {cal.data && !Object.values(days).includes("available") && (
        <p role="status" className={cn(note, "mt-3 bg-brand-soft")}>
          No availability this month. Try the next month.
        </p>
      )}

      {date && (
        <fieldset className="mt-6" disabled={busy}>
          <legend className="mb-2 font-semibold">Available slots · {fmtDay(date)}</legend>
          {slots.isPending && <p role="status" className="text-sm text-muted">Loading times…</p>}
          {slots.isError && (
            <p role="alert" className={cn(note, "bg-brand-soft")}>
              Times couldn't load.{" "}
              <button type="button" className="font-semibold text-brand underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand rounded" onClick={() => slots.refetch()}>Try again</button>
            </p>
          )}
          {!busy && slots.data && slots.data.slots.length === 0 && (
            <p role="status" className={cn(note, "bg-brand-soft")}>
              Nothing left on this day.{" "}
              {nextOpen
                ? <button type="button" className="font-semibold text-brand underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand rounded" onClick={() => pickDate(nextOpen)}>See {fmtDay(nextOpen)}</button>
                : "Try another month."}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {slots.data?.slots.map((s) => (
              <label
                key={s.start}
                className={cn(
                  "relative flex h-11 cursor-pointer items-center justify-center rounded-xl border text-sm transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand",
                  slot === s.start ? "border-brand bg-brand-soft font-semibold text-brand-dark" : "border-line hover:bg-brand-soft/60"
                )}
              >
                <input type="radio" name="slot" value={s.start} checked={slot === s.start} onChange={() => pickSlot(s.start)} className="absolute inset-0 cursor-pointer opacity-0" />
                {fmtTime(s.start)}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div aria-live="assertive" aria-atomic="true">
        {conflict && (
          <p role="alert" className={cn(note, "mt-4 border border-amber-300 bg-amber-50 text-amber-900")}>
            <strong>That time was just taken.</strong> We've refreshed the list. Pick another time and your email will stay filled in.
          </p>
        )}
        {ambiguous && (
          <div role="alert" className={cn(note, "mt-4 border border-amber-300 bg-amber-50 text-amber-900")}>
            <strong>Your earlier attempt may have gone through.</strong> We can't confirm it from here. Check {email.trim()} for a confirmation, or choose a different time.
            <div className="mt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => { setSlot(null); resetAttempt(); }}>Choose another time</Button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={submit} noValidate className="mt-6 space-y-3">
        <div>
          <label htmlFor="booking-email" className="block text-sm font-semibold">Email address</label>
          <Input
            id="booking-email"
            type="email"
            autoComplete="email"
            maxLength={254}
            placeholder="name@company.com"
            value={email}
            disabled={busy}
            className="mt-1 font-normal"
            onChange={(e) => { setEmail(e.target.value); resetAttempt(); }}
            aria-invalid={!!errs.email}
            aria-describedby={[errs.email ? "email-err" : "", errs.slot ? "slot-err" : ""].filter(Boolean).join(" ") || undefined}
          />
        </div>

        <div aria-live="assertive" aria-atomic="true">
          {errs.email && <p id="email-err" role="alert" className="text-sm text-red-700">{errs.email}</p>}
          {errs.slot && <p id="slot-err" role="alert" className="text-sm text-red-700">{errs.slot}</p>}
        </div>

        {slot && (
          <p className="rounded-xl border-l-4 border-brand bg-brand-soft px-3 py-2 text-sm">
            {service.name} with {service.provider.name}<br />
            <strong>{fmtDateTime(slot)}</strong>
          </p>
        )}

        <Button type="submit" disabled={busy} className="w-full">
          {busy
            ? <><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />Booking…</>
            : <><CalendarCheck className="h-4 w-4" aria-hidden />Confirm booking</>}
        </Button>

        <div role="status" aria-live="polite">
          {confirming && (
            <p className={cn(note, "bg-brand-soft")}>
              We're confirming your booking. Keep this page open, there's no need to book again.
            </p>
          )}
        </div>

        {unsure && (
          <div role="alert" className={cn(note, "border border-amber-300 bg-amber-50 text-amber-900")}>
            <strong>We couldn't confirm your booking yet.</strong> It may still have gone through. Retrying is safe: we use the same booking reference, so you won't be booked twice.
            <div className="mt-2"><Button type="submit" variant="outline" size="sm">Retry booking</Button></div>
          </div>
        )}
        {rejected && (
          <p role="alert" className="text-sm text-red-700">
            {err?.message || "The booking was rejected."} Check your details and try again.
          </p>
        )}
      </form>
    </section>
  );
}
