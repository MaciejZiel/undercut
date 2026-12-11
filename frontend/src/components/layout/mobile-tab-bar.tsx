"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, isActive } from "@/lib/nav";
import { TAB_ICONS } from "@/components/ui/icons";

/** Bottom tab bar, visible below 768 px. Archive opens a list of its pages. */
export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main (mobile)"
      data-testid="mobile-tab-bar"
      className="fixed inset-x-0 bottom-0 z-40 bg-surface md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item, pathname);
          const Icon = TAB_ICONS[item.icon];
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`t-fast group flex h-[4.25rem] flex-col items-center justify-center gap-1 text-sm font-semibold ${
                  active ? "text-fg" : "text-muted hover:text-fg"
                }`}
              >
                <span
                  className={`t-fast flex h-7 w-12 items-center justify-center rounded-full ${active ? "bg-accent text-accent-fg" : ""}`}
                >
                  <Icon />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
