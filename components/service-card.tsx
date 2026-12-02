import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/lib/schemas";
import { money } from "@/lib/time";
import ServiceImage from "./service-image";
import { Skeleton } from "./ui/skeleton";

export function ServiceCard({ s }: { s: Service }) {
  return (
    <li className="group overflow-hidden rounded-2xl border border-line bg-white shadow-sm focus-within:outline focus-within:outline-2 focus-within:outline-brand">
      <Link href={`/services/${s.id}`} className="block outline-none">
        <ServiceImage src={s.imageUrls[0]} name={s.name} className="aspect-[4/3] w-full" />
        <div className="space-y-2 p-4">
          {s.category && (
            <span className="inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand-dark">
              {s.category.name}
            </span>
          )}
          <h2 className="font-semibold leading-snug">{s.name}</h2>
          <p className="flex items-center gap-2 text-sm text-muted">
            <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-brand-soft text-[10px] font-semibold text-brand">{s.provider.name.charAt(0)}</span>
            {s.provider.name}
          </p>
          <div className="flex items-center justify-between pt-1">
            <span className="text-xl font-bold">{money(s.price)}</span>
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white"><ArrowRight className="h-4 w-4" /></span>
          </div>
        </div>
      </Link>
    </li>
  );
}
export const CardSkeletons = ({ n = 6 }: { n?: number }) => (
  <ul
    aria-busy="true"
    aria-label="Loading services..."
    className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
  >
    <li className="sr-only">Loading services, please wait.</li>
    {Array.from({ length: n }).map((_, i) => (
      <li key={i} aria-hidden="true" className="space-y-3 rounded-2xl border border-line bg-white p-0 pb-4">
        <Skeleton className="aspect-[4/3] rounded-b-none" />
        <Skeleton className="mx-4 h-4 w-3/4" />
        <Skeleton className="mx-4 h-4 w-1/3" />
      </li>
    ))}
  </ul>
);
