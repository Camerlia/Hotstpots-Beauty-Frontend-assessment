import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";

export function ErrorState({ title, error, onRetry }: { title: string; error: unknown; onRetry: () => void }) {
  const e = error instanceof ApiError ? error : null;
  const message = !e || e.status === 0
    ? "The connection failed or took too long."
    : `The server replied: ${e.message}.`;
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      {/* role="alert" on the message only so only the description is announced as a live alert */}
      <p role="alert" className="mx-auto mt-2 max-w-md text-muted">{message}</p>
      <Button className="mt-5" onClick={onRetry}>Try again</Button>
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
