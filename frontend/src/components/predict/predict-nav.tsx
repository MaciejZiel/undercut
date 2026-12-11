"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/predict", label: "Next race" },
  { href: "/predict/history", label: "My picks" },
  { href: "/predict/leaderboard", label: "Leaderboard" },
  { href: "/leagues", label: "Leagues" },
] as const;

export function PredictNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Predictions" className="mb-8 overflow-x-auto overflow-y-hidden">
      <ul className="flex w-full gap-1 rounded-full bg-surface p-1 sm:inline-flex sm:w-auto">
        {TABS.map((t) => {
          const active = t.href === "/predict" ? pathname === "/predict" || /^\/predict\/\d/.test(pathname) : pathname === t.href || pathname.startsWith(`${t.href}/`);
          return (
            <li key={t.href} className="flex-auto sm:flex-none">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`t-fast block whitespace-nowrap rounded-full px-2.5 py-2 text-center text-sm font-semibold sm:px-4 ${active ? "bg-surface-3 text-fg" : "text-muted hover:text-fg"}`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
