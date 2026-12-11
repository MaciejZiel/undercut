"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, isActive } from "@/lib/nav";
import { NavMenu } from "./nav-menu";

function linkClass(active: boolean) {
  return [
    "t-fast inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold",
    active ? "bg-surface-2 text-fg" : "text-muted hover:text-fg",
  ].join(" ");
}

/** Desktop navigation (hidden below 768 px, where the tab bar takes over). */
export function MainNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden md:block">
      <ul className="flex items-center">
        {NAV_ITEMS.map((item) =>
          item.children ? (
            <NavMenu key={item.href} item={item} linkClass={linkClass} />
          ) : (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item, pathname) ? "page" : undefined}
                className={linkClass(isActive(item, pathname))}
              >
                {item.label}
              </Link>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
