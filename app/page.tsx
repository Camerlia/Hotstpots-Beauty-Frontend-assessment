"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarClock, ChevronDown, Clock, MailCheck, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/components/query-state";
import ServiceImage from "@/components/service-image";
import { CardSkeletons, ServiceCard } from "@/components/service-card";
import { useCategories, useServices } from "@/lib/hooks";

const perks = [
  { icon: CalendarClock, title: "Easy booking", body: "in minutes" },
  { icon: Clock, title: "Live availability", body: "pick a real open slot" },
  { icon: MailCheck, title: "Just your email", body: "no account needed" },
];

export default function Home() {
  const router = useRouter();
  const [category, setCategory] = useState("");
  const [text, setText] = useState("");
  const cats = useCategories();
  const popular = useServices({ category: "", min: "", max: "", q: "", page: 1 });
  const items = (popular.data?.data ?? []).slice(0, 4);
  const hero = items[0];

  const go = () => {
    const p = new URLSearchParams();
    if (category) p.set("category", category);
    if (text.trim()) p.set("q", text.trim().slice(0, 100));
    router.push(`/services${p.size ? `?${p.toString()}` : ""}`);
  };

  return (
    <>
      <section className="relative grid items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-soft via-pink-100 to-pink-200 p-6 sm:p-10 md:grid-cols-2">
        <div>
          <h1 className="font-display text-4xl font-bold leading-tight sm:text-6xl">
            Look Good.<br />Feel Amazing.
          </h1>
          <p className="mt-4 max-w-md text-lg text-ink/80">
            Discover and book premium beauty services, then confirm with just your email.
          </p>
          <form className="mt-6 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); go(); }}>
            <label className="sr-only" htmlFor="hero-search">Search services</label>
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="hero-search"
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={100}
                placeholder="Search services or providers..."
                className="h-12 rounded-full pl-11 pr-4"
                enterKeyHint="search"
                autoComplete="off"
              />
            </div>
            <div className="flex gap-3">
              <label className="sr-only" htmlFor="hero-cat">Category</label>
              <div className="relative flex-1">
                <select
                  id="hero-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-12 w-full appearance-none rounded-full border border-line bg-white pl-4 pr-10 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <option value="">All categories</option>
                  {cats.data?.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              </div>
              <Button size="default" className="h-12 shrink-0 px-8" type="submit">Browse services</Button>
            </div>
          </form>
        </div>
        <div className="hidden md:block">
          <ServiceImage
            src={hero?.imageUrls[0]}
            name={hero?.name ?? "H"}
            className="aspect-[4/5] w-full max-w-sm justify-self-end rounded-[2.5rem] rounded-tr-[6rem] shadow-lg md:ml-auto"
          />
        </div>
      </section>

      <ul className="mx-auto mt-6 grid max-w-3xl gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:grid-cols-3">
        {perks.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex items-center gap-3">
            <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-sm">
              <strong className="block">{title}</strong>
              <span className="text-muted">{body}</span>
            </span>
          </li>
        ))}
      </ul>

      <section className="mt-12" aria-labelledby="popular-h">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 id="popular-h" className="font-display text-2xl font-bold">Popular services</h2>
          <Link href="/services" aria-label="View all services" className="text-sm font-semibold text-brand hover:underline">
            View all
          </Link>
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {popular.isPending ? "Loading popular services..." : ""}
        </p>
        {popular.isPending && <CardSkeletons n={4} />}
        {popular.isError && (
          <ErrorState title="We couldn't load services" error={popular.error} onRetry={() => popular.refetch()} />
        )}
        {items.length > 0 && (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((s) => <ServiceCard key={s.id} s={s} />)}
          </ul>
        )}
      </section>
    </>
  );
}
