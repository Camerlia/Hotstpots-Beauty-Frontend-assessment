"use client";
import { Button } from "@/components/ui/button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
      <h1 className="font-display text-2xl font-bold">Something went wrong</h1>

      <p role="alert" className="mx-auto mt-2 max-w-md text-muted">
        {error?.message || "The page hit an unexpected problem."}
      </p>
      {error?.digest && (
        <p className="mt-1 font-mono text-xs text-muted" aria-label={`Error reference: ${error.digest}`}>
          {error.digest}
        </p>
      )}
      <Button className="mt-5" onClick={reset}>Reload this page</Button>
    </div>
  );
}
