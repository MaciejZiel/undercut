import { LoadingSkeleton } from "./loading-skeleton";

/** Fixed heights so content swaps in without layout shift. */
export function ListPageSkeleton({ rows = 10, filters = true }: { rows?: number; filters?: boolean }) {
  return (
    <div>
      <div className="mb-8">
        <div className="skeleton mb-3 h-9 w-56 max-w-full" />
        <div className="skeleton h-4 w-80 max-w-full" />
      </div>
      {filters && <div className="skeleton mb-5 h-[4.25rem] w-full" aria-hidden="true" />}
      <LoadingSkeleton variant="table" rows={rows} />
    </div>
  );
}

export function DetailPageSkeleton() {
  return (
    <div>
      <div aria-hidden="true">
        <div className="skeleton mb-3 h-4 w-40" />
        <div className="skeleton mb-8 h-44 w-full rounded-[1.25rem] sm:h-52" />
      </div>
      <div className="mb-12 grid gap-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" aria-hidden="true">
        <div className="skeleton h-40" />
        <div className="skeleton h-40" />
      </div>
      <LoadingSkeleton variant="table" rows={6} />
    </div>
  );
}
