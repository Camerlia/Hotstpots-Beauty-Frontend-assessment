"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function ServiceImage({ src, name, className }: { src?: string; name: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken)
    return (
      <div
        role="img"
        aria-label={name}
        className={cn("grid place-items-center bg-gradient-to-br from-brand-soft to-pink-200 font-display text-5xl text-brand/60", className)}
      >
        {name.charAt(0)}
      </div>
    );
  return <img src={src} alt={name} loading="lazy" onError={() => setBroken(true)} className={cn("object-cover", className)} />;
}
