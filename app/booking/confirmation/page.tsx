"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CalendarCheck, Check } from "lucide-react";
import { EmptyState } from "@/components/query-state";
import { buttonVariants } from "@/components/ui/button";
import { PROVIDER_TZ, fmtDateTime, money } from "@/lib/time";
import { cn } from "@/lib/utils";

type Saved = {
  booking: { id: string; startsAt: string };
  email: string;
  service: { name: string; provider: string; price: number; image?: string };
};

export default function Confirmation() {
  const [data, setData] = useState<Saved | null | undefined>(undefined);
  const h1 = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try { setData(JSON.parse(sessionStorage.getItem("hsb:last-booking") ?? "null")); }
    catch { setData(null); }
  }, []);

  useEffect(() => { if (data !== undefined) h1.current?.focus(); }, [data]);

  if (data === undefined) return <p role="status" className="text-muted">Loading...</p>;

  if (!data) return (
    <>
      <h1 className="sr-only">No recent booking found</h1>
      <EmptyState
        title="No recent booking found"
        body="Bookings are only shown right after you make them."
        action={<Link href="/services" className={buttonVariants()}>Browse services</Link>}
      />
    </>
  );

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-line bg-white p-8 text-center shadow-sm">
      <span aria-hidden className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-soft text-brand">
        <Check className="h-9 w-9" />
      </span>
      <h1 ref={h1} tabIndex={-1} className="mt-5 font-display text-3xl font-bold outline-none">Booking confirmed</h1>
      <p className="mt-2 text-muted">
        A confirmation has been sent to <strong className="text-ink">{data.email}</strong>.
      </p>
      <dl className="mt-6 space-y-3 rounded-2xl bg-brand-soft p-5 text-left text-sm">
        <div className="flex gap-3">
          <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
          <div>
            <dt className="sr-only">When</dt>
            <dd className="font-semibold">{fmtDateTime(data.booking.startsAt)}</dd>
          </div>
        </div>
        <div><dt className="text-muted">Service</dt><dd className="font-medium">{data.service.name} ({money(data.service.price)})</dd></div>
        <div><dt className="text-muted">Provider</dt><dd className="font-medium">{data.service.provider}</dd></div>
        <div><dt className="text-muted">Time zone</dt><dd className="font-medium">{PROVIDER_TZ}</dd></div>
        <div><dt className="text-muted">Reference</dt><dd className="break-all font-mono text-xs text-muted">{data.booking.id}</dd></div>
      </dl>
      <Link href="/services" className={cn(buttonVariants(), "mt-6 w-full")}>Book another service</Link>
    </div>
  );
}
