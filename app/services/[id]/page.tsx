"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import BookingPanel from "@/components/booking-panel";
import { ErrorState } from "@/components/query-state";
import ServiceImage from "@/components/service-image";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { useService } from "@/lib/hooks";
import { money } from "@/lib/time";

export default function ServicePage() {
  const { id } = useParams<{ id: string }>();
  const q = useService(id);
  const svc = q.data;
  const notFound = q.error instanceof ApiError && q.error.status === 404;

  return (
    <>
      <Link href="/services" className="mb-5 inline-flex items-center gap-2 text-sm font-medium hover:text-brand"><ArrowLeft className="h-4 w-4" aria-hidden />Back to services</Link>
      {q.isPending && <div aria-busy className="grid gap-8 lg:grid-cols-2"><Skeleton className="aspect-[4/3]" /><Skeleton className="h-96" /></div>}
      {q.isError && (notFound
        ? <ErrorState title="We couldn’t find that service" error={new ApiError(404, "It may have been removed")} onRetry={() => history.back()} />
        : <ErrorState title="We couldn’t load this service" error={q.error} onRetry={() => q.refetch()} />)}
      {svc && (
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <div>
            <ServiceImage src={svc.imageUrls[0]} name={svc.name} className="aspect-[4/3] w-full rounded-3xl" />
            {svc.imageUrls.length > 1 && (
              <ul className="mt-3 flex gap-2 overflow-x-auto">{svc.imageUrls.slice(0, 4).map((u) => <li key={u}><ServiceImage src={u} name={svc.name} className="h-16 w-16 rounded-xl" /></li>)}</ul>
            )}
            <h1 className="mt-6 font-display text-3xl font-bold sm:text-4xl">{svc.name}</h1>
            <p className="mt-3 text-3xl font-bold text-brand">{money(svc.price)}</p>
            <dl className="mt-5 divide-y divide-line rounded-2xl border border-line bg-white text-sm">
              <div className="flex gap-4 px-4 py-3"><dt className="w-24 text-muted">Provider</dt><dd className="font-medium">{svc.provider.name}</dd></div>
              {svc.category && <div className="flex gap-4 px-4 py-3"><dt className="w-24 text-muted">Category</dt><dd className="font-medium">{svc.category.name}</dd></div>}
            </dl>
          </div>
          <div className="lg:sticky lg:top-6"><BookingPanel service={svc} /></div>
        </div>
      )}
    </>
  );
}
