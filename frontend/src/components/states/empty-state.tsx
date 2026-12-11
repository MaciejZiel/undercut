import Link from "next/link";
import type { ReactNode } from "react";

/** Icon, one sentence, one action. */
export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: { label: string; href: string };
  icon?: ReactNode;
}) {
  return (
    <section className="rounded-xl bg-surface p-6">
      {icon && <div className="mb-3 text-muted">{icon}</div>}
      <h2 className="heading text-lg">{title}</h2>
      {description && <p className="mt-1 max-w-xl text-muted">{description}</p>}
      {action && (
        <Link
          href={action.href}
          className="press mt-4 inline-flex min-h-10 items-center rounded-full bg-surface-2 px-4 py-2 text-sm font-semibold hover:bg-surface-3"
        >
          {action.label}
        </Link>
      )}
    </section>
  );
}
