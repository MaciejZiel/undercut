"use client";

import { AlertIcon } from "@/components/ui/icons";

/** Network or 5xx failure. Scoped to a region so the rest of the page keeps working. */
export function ErrorState({
  title = "Could not load the data",
  description = "Something went wrong on our side. Your connection may be fine.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <section role="alert" className="flex gap-4 rounded-xl bg-surface p-6">
      <AlertIcon className="mt-0.5 size-6 shrink-0 text-danger" />
      <div>
        <h2 className="heading text-lg">{title}</h2>
        <p className="mt-1 max-w-xl text-muted">{description}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="press mt-4 inline-flex min-h-10 items-center rounded-full bg-surface-2 px-4 py-2 text-sm font-semibold hover:bg-surface-3"
          >
            Try again
          </button>
        )}
      </div>
    </section>
  );
}
