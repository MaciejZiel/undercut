import { Suspense } from "react";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { circuitHref } from "@/lib/routes";
import { notFound } from "next/navigation";
import { DetailPageSkeleton } from "@/components/states/page-skeletons";
import { EmptyState } from "@/components/states/empty-state";
import { TrackOutline } from "@/components/catalog/track-outline";
import { EntityHeader } from "@/components/ui/entity-header";
import { ConstructorLink, DriverLink, Nationality } from "@/components/ui/entity-links";
import { CircuitWinnersTable, MostWinsList } from "@/components/catalog/circuit-tables";
import { getCircuit } from "@/lib/api/queries";
import { formatDate, formatInteger, formatLapTime, formatLength } from "@/lib/format";
import { isSlug } from "@/lib/url";
import { orDash } from "@/components/ui/value";
import { ArrowUpRightIcon } from "@/components/ui/icons";

export async function generateMetadata({ params }: PageProps<"/circuits/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const circuit = isSlug(slug) ? await getCircuit(slug) : null;
  if (!circuit) return { title: "Circuit not found" };
  return pageMetadata({
    title: circuit.name,
    description: `${circuit.name}${circuit.country ? `, ${circuit.country}` : ""}: every Grand Prix winner and the record holders.`,
    path: circuitHref(slug),
  });
}

export default function CircuitPage({ params }: PageProps<"/circuits/[slug]">) {
  return (
    <Suspense fallback={<DetailPageSkeleton />}>
      <CircuitDetail params={params} />
    </Suspense>
  );
}

function OsmMap({ lat, lng, name }: { lat: number; lng: number; name: string }) {
  const d = 0.02;
  const bbox = [lng - d, lat - d, lng + d, lat + d].map((n) => n.toFixed(5)).join("%2C");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)}%2C${lng.toFixed(5)}`;
  return (
    <section aria-labelledby="map-h" className="mb-10">
      <h2 id="map-h" className="mb-3 heading text-xl sm:text-[1.375rem]">
        Location
      </h2>
      {/* Not lazy: a lazily loaded frame lets the map measure a container that has no width yet and draw only part of it. */}
      <iframe
        title={`Map of ${name}`}
        src={src}
        referrerPolicy="no-referrer"
        className="osm-map h-72 w-full rounded-xl bg-surface-2"
      />
      <p className="mt-2 text-sm text-muted">
        <a
          className="inline-flex items-center gap-1 font-semibold text-fg underline underline-offset-4 hover:text-accent"
          href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=15/${lat}/${lng}`}
          rel="noopener noreferrer"
        >
          View larger map
          <ArrowUpRightIcon className="size-3.5" />
        </a>{" "}
        (OpenStreetMap contributors)
      </p>
    </section>
  );
}

async function CircuitDetail({ params }: { params: PageProps<"/circuits/[slug]">["params"] }) {
  const { slug } = await params;
  const c = isSlug(slug) ? await getCircuit(slug) : null;
  if (!c) notFound();

  const lapRecord = formatLapTime(c.lap_record_ms);

  return (
    <>
      <EntityHeader
        title={c.name}
        breadcrumbs={[{ label: "Circuits", href: "/circuits" }, { label: c.name }]}
        subtitle={
          <>
            <Nationality value={c.country} />
            {c.locality && <span>{c.locality}</span>}
          </>
        }
      />
      <div className="mb-12 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {c.outline && (
          <figure className="m-0">
            <TrackOutline outline={c.outline} name={c.name} lapMs={c.lap_record_ms} seed={c.slug} className="mx-auto max-h-72 w-full sm:max-h-[28rem]" />
          </figure>
        )}
        {!c.outline && (
          <figure className="m-0 flex min-h-56 flex-col items-center justify-center rounded-xl bg-surface p-6 text-center">
            <p className="display text-5xl text-ghost sm:text-7xl">{c.country}</p>
            <figcaption className="label mt-3">
              No track outline for this circuit. Free map data exists only for the layouts used since 2023 and a few older ones.
            </figcaption>
          </figure>
        )}
        <div className="grid content-center gap-1 self-center rounded-xl bg-surface p-2">
          <div className="px-4 pb-4 pt-3">
            <p className="label">Lap record</p>
            {lapRecord ? (
              <>
                <p className="numeral mt-2 text-5xl">{lapRecord}</p>
                {(c.lap_record_driver || c.lap_record_year) && (
                  <p className="mt-2 text-muted">{[c.lap_record_driver, c.lap_record_year].filter(Boolean).join(", ")}</p>
                )}
              </>
            ) : (
              <p className="mt-1 text-muted">No lap record in our data</p>
            )}
          </div>
          <dl aria-label={`${c.name} facts`} className="grid gap-1">
            {[
              { label: "Lap length", value: formatLength(c.length_m) },
              { label: "Grands Prix", value: formatInteger(c.gp_count) },
              { label: "Last Grand Prix", value: formatDate(c.last_gp_date) },
            ].map((f) => (
              <div key={f.label} className="flex items-baseline justify-between gap-4 rounded-lg px-4 py-2.5 odd:bg-surface-2">
                <dt className="text-muted">{f.label}</dt>
                <dd className="timing text-right font-bold">{orDash(f.value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {c.lat != null && c.lng != null && <OsmMap lat={c.lat} lng={c.lng} name={c.name} />}
      <section aria-labelledby="records-h" className="mb-10">
        <h2 id="records-h" className="mb-3 heading text-xl sm:text-[1.375rem]">
          Most wins
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <MostWinsList
            title="Drivers"
            items={c.most_wins_drivers.map((d) => ({
              key: d.slug,
              wins: d.wins,
              node: <DriverLink slug={d.slug} name={d.name} />,
            }))}
          />
          <MostWinsList
            title="Constructors"
            items={c.most_wins_teams.map((t) => ({
              key: t.slug,
              wins: t.wins,
              node: <ConstructorLink slug={t.slug} name={t.name} color={t.color} />,
            }))}
          />
        </div>
      </section>
      <section aria-labelledby="winners-h">
        <h2 id="winners-h" className="mb-3 heading text-xl sm:text-[1.375rem]">
          Winners
        </h2>
        {c.winners.length === 0 ? (
          <EmptyState title="No winners yet" description="No Grand Prix has been completed at this circuit." />
        ) : (
          <CircuitWinnersTable winners={c.winners} />
        )}
      </section>
    </>
  );
}
