import { DetailsDismiss } from "@/components/ui/details-dismiss";
import { ChevronDownIcon } from "@/components/ui/icons";
import { siteUrl } from "@/lib/seo";
import { icsHref } from "./time";

/**
 * "Add to calendar" with a choice, no JavaScript needed: Google Calendar and any calendar app that
 * understands webcal subscribe to the live feed (so a changed session time follows on its own), and the
 * file download stays for everything else. Google and the apps fetch the feed from the public site address.
 */
export function AddToCalendar({
  year,
  round,
  label,
  srName,
  className = "",
  align = "left",
}: {
  year: number;
  round?: number | null;
  label: string;
  /** Appended to the label for screen readers, so many menus on one page stay distinguishable. */
  srName?: string;
  className?: string;
  align?: "left" | "right";
}) {
  const path = icsHref(year, round);
  const host = siteUrl().replace(/^https?:\/\//, "");
  const webcal = `webcal://${host}${path}`;
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  const item = "t-fast block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-surface-3";
  return (
    <details className="group relative">
      <DetailsDismiss />
      <summary
        className={`t-fast inline-flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-full bg-surface-2 px-4 text-sm font-semibold hover:bg-surface-3 group-open:bg-surface-3 [&::-webkit-details-marker]:hidden ${className}`}
      >
        <span>
          {label}
          {srName && <span className="sr-only">: {srName}</span>}
        </span>
        <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <ul
        className={`absolute z-20 mt-1 w-64 rounded-xl bg-surface-2 p-1 shadow-[0_16px_40px_rgb(0_0_0/0.45)] ${align === "right" ? "right-0" : "left-0"}`}
      >
        <li>
          <a href={google} target="_blank" rel="noopener noreferrer" className={item}>
            Google Calendar
          </a>
        </li>
        <li>
          <a href={webcal} className={item}>
            Apple Calendar, Outlook and others
          </a>
        </li>
        <li>
          <a href={path} className={item}>
            Download the file (.ics)
          </a>
        </li>
      </ul>
    </details>
  );
}
