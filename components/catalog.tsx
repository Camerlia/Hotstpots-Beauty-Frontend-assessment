"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCategories, useServices } from "@/lib/hooks";
import { priceFilterSchema } from "@/lib/schemas";
import { cn, matchesSearch } from "@/lib/utils";
import { EmptyState, ErrorState } from "./query-state";
import { CardSkeletons, ServiceCard } from "./service-card";

export default function Catalog() {
  const params = useSearchParams();
  const router = useRouter();
  const category = params.get("category") ?? "";
  const min = params.get("min") ?? "";
  const max = params.get("max") ?? "";
  const q = params.get("q") ?? "";
  const sort = params.get("sort") ?? "popular";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [lo, setLo] = useState(min);
  const [hi, setHi] = useState(max);
  const [priceErr, setPriceErr] = useState("");
  const [text, setText] = useState(q);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);

  const cats = useCategories();
  const list = useServices({ category, min, max, q, page });

  function update(patch: Record<string, string>, keepPage = false) {
    const p = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v && v !== "popular" ? p.set(k, v) : p.delete(k)));
    if (!keepPage) p.delete("page");
    router.replace(`/services?${p.toString()}`, { scroll: false });
  }

  useEffect(() => { setLo(min); setHi(max); }, [min, max]);
  useEffect(() => { setText(q); }, [q]);

  useEffect(() => {
    if (text.trim() === q) return;
    const t = setTimeout(() => update({ q: text.trim().slice(0, 100) }), 350);
    return () => clearTimeout(t);
     
  }, [text]);

  useEffect(() => {
    if (lo === min && hi === max) return;
    const t = setTimeout(() => {
      const r = priceFilterSchema.safeParse({ min: lo, max: hi });
      if (!r.success) return setPriceErr(r.error.issues[0].message);
      setPriceErr("");
      update({ min: lo.trim(), max: hi.trim() });
    }, 500);
    return () => clearTimeout(t);
     
  }, [lo, hi]);

  useEffect(() => {
    if (filtersOpen) {
      const id = setTimeout(() => drawerCloseRef.current?.focus(), 50);
      return () => clearTimeout(id);
    } else {
      filterTriggerRef.current?.focus();
    }
  }, [filtersOpen]);

  useEffect(() => {
    if (!filtersOpen) return;
    const panel = drawerPanelRef.current;
    if (!panel) return;
    const getFocusable = () =>
      Array.from(panel.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
      )).filter((el) => !el.closest("[disabled]"));

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); setFiltersOpen(false); return; }
      if (e.key !== "Tab") return;
      const els = getFocusable();
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [filtersOpen]);

  const items = useMemo(() => {
    const d = (list.data?.data ?? []).filter((s) => matchesSearch(s, q));
    if (sort === "price-asc") d.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") d.sort((a, b) => b.price - a.price);
    return d;
  }, [list.data, sort, q]);

  const pg = list.data?.pagination;
  const filtered = Boolean(category || min || max || q);
  const searching = q.trim().length > 0;
  const clear = () => { router.replace("/services"); setFiltersOpen(false); };
  const filterCount = [category, min, max].filter(Boolean).length;

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Filter services</h2>
        {filtered && (
          <button onClick={clear} className="text-sm font-medium text-brand hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand rounded">
            Clear all
          </button>
        )}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Categories</h3>
        {cats.isError && (
          <p className="text-sm text-muted">
            Categories couldn't load.{" "}
            <button className="text-brand underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand rounded" onClick={() => cats.refetch()}>Retry</button>
          </p>
        )}
        <ul className="space-y-1">
          {[{ id: "", name: "All categories" }, ...(cats.data?.data ?? [])].map((c) => (
            <li key={c.id}>
              <button
                aria-pressed={category === c.id}
                onClick={() => { update({ category: c.id }); setFiltersOpen(false); }}
                className={cn(
                  "w-full rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand",
                  category === c.id && "bg-brand-soft font-semibold text-brand-dark"
                )}
              >{c.name}</button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Price range</h3>
        <div className="flex items-center gap-2">
          <label className="flex-1 text-xs font-medium text-ink">
            Min
            <Input type="number" min="0" inputMode="numeric" value={lo} onChange={(e) => setLo(e.target.value)} aria-invalid={!!priceErr} />
          </label>
          <label className="flex-1 text-xs font-medium text-ink">
            Max
            <Input type="number" min="0" inputMode="numeric" value={hi} onChange={(e) => setHi(e.target.value)} aria-invalid={!!priceErr} />
          </label>
        </div>
        {priceErr && <p role="alert" className="mt-2 text-sm text-red-700">{priceErr}</p>}
      </div>
      <label className="block text-sm font-semibold">
        Sort by
        <select
          value={sort}
          onChange={(e) => update({ sort: e.target.value }, true)}
          className="mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
        >
          <option value="popular">Most popular</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <aside aria-label="Filter services" className="hidden h-fit rounded-2xl border border-line bg-white p-5 lg:block">
        {FilterPanel}
      </aside>

      {filtersOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Filter services">
          <div className="absolute inset-0 bg-ink/40" aria-hidden="true" onClick={() => setFiltersOpen(false)} />
          <div ref={drawerPanelRef} className="absolute bottom-0 left-0 right-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-lg font-bold">Filters</span>
              <button
                ref={drawerCloseRef}
                onClick={() => setFiltersOpen(false)}
                aria-label="Close filters"
                className="grid h-11 w-11 place-items-center rounded-full hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            {FilterPanel}
            <Button className="mt-6 w-full" onClick={() => setFiltersOpen(false)}>Show results</Button>
          </div>
        </div>
      )}

      <section aria-label="Results">
        <div className="mb-4 flex gap-2">
          <form role="search" onSubmit={(e) => { e.preventDefault(); update({ q: text.trim().slice(0, 100) }); }} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                type="search"
                name="q"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Search services or providers…"
                maxLength={100}
                aria-label="Search services"
                enterKeyHint="search"
                className="pl-10 pr-10"
                autoComplete="off"
              />
              {text && (
                <button
                  type="button"
                  onClick={() => { setText(""); if (q) update({ q: "" }); }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-brand-soft hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </div>
            <Button type="submit" variant="outline" className="shrink-0">Search</Button>
          </form>

          <button
            ref={filterTriggerRef}
            onClick={() => setFiltersOpen(true)}
            aria-label={`Filters${filterCount ? ` (${filterCount} active)` : ""}`}
            aria-expanded={filtersOpen}
            aria-haspopup="dialog"
            className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink transition hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            {filterCount > 0 && (
              <span aria-hidden className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-brand text-[10px] font-bold text-white">
                {filterCount}
              </span>
            )}
          </button>
        </div>

        <p role="status" aria-live="polite" className="mb-4 font-semibold">
          {searching
            ? `${items.length} result${items.length === 1 ? "" : "s"} for "${q}"`
            : list.isPending
              ? "Loading services…"
              : pg
                ? `${pg.total} service${pg.total === 1 ? "" : "s"} found`
                : ""}
        </p>

        {list.isError && !list.data && (
          <ErrorState title="We couldn't load services" error={list.error} onRetry={() => list.refetch()} />
        )}
        {list.isPending && <CardSkeletons />}
        {list.data && items.length === 0 && (
          <EmptyState
            title={searching ? `No results for "${q}"` : "No services match"}
            body={
              searching
                ? "Check the spelling, or try a shorter word — search covers service, provider and category names."
                : "Try a different category or widen your price range."
            }
            action={filtered && <Button onClick={clear}>Clear filters</Button>}
          />
        )}
        {items.length > 0 && (
          <ul
            aria-busy={list.isPlaceholderData}
            className={cn("grid gap-5 sm:grid-cols-2 xl:grid-cols-3 transition-opacity", list.isPlaceholderData && "opacity-60")}
          >
            {items.map((s) => <ServiceCard key={s.id} s={s} />)}
          </ul>
        )}

        {pg && !searching && pg.totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-4">
            <Button variant="outline" size="sm" disabled={pg.isFirst} onClick={() => update({ page: String(page - 1) }, true)} aria-label="Previous page">Previous</Button>
            <span className="text-sm" aria-live="polite" aria-atomic="true">Page {pg.page} of {pg.totalPages}</span>
            <Button variant="outline" size="sm" disabled={pg.isLast} onClick={() => update({ page: String(page + 1) }, true)} aria-label="Next page">Next</Button>
          </nav>
        )}
      </section>
    </div>
  );
}
