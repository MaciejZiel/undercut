import Link from "next/link";
import { SearchBox } from "@/components/layout/search-box";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-start py-10">
      <p className="numeral text-8xl text-accent">404</p>
      <h1 className="display mt-2 text-4xl">Page not found</h1>
      <p className="mt-3 text-muted">
        This page does not exist or has moved. Search for a driver, team or circuit, or go back to the home page.
      </p>
      <SearchBox className="mt-6 w-full" />
      <Link
        href="/"
        className="press mt-5 inline-flex min-h-11 items-center rounded-full bg-accent px-6 py-2 text-sm font-bold text-accent-fg hover:bg-accent-hover"
      >
        Back to the home page
      </Link>
    </section>
  );
}
