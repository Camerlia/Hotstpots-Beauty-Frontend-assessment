import Link from "next/link";
import { Flame } from "lucide-react";

export default function SiteHeader() {
  return (
    <header className="border-b border-line/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 rounded-lg">
          <Flame className="h-8 w-8 fill-brand/15 text-brand" aria-hidden />
          <span className="font-display text-lg font-bold leading-[1.05]">HotSpots<br />Beauty</span>
        </Link>
        <nav aria-label="Main"><Link href="/services" className="rounded-lg px-3 py-2 text-sm font-medium hover:text-brand">Services</Link></nav>
      </div>
    </header>
  );
}
