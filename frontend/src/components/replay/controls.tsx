"use client";

import { formatClock, SPEEDS } from "@/lib/replay/format";
import { lapAtTime } from "@/lib/replay/frame";
import type { PlaybackController } from "@/lib/replay/controller";
import { usePlayback } from "./use-playback";

const btn = "t-fast inline-flex min-h-9 items-center justify-center rounded-full bg-surface-2 px-3.5 text-sm font-semibold tabular-nums hover:bg-surface-3";
const speedBtn = "t-fast min-h-8 rounded-full px-3 text-sm font-semibold tabular-nums text-muted hover:text-fg aria-pressed:bg-surface-3 aria-pressed:text-fg";

export const SEEK_STEP_S = 10;

export function Controls({
  controller,
  laps,
  totalLaps,
  duration,
}: {
  controller: PlaybackController;
  laps: { lap: number; t: number }[];
  totalLaps: number | null;
  duration: number;
}) {
  const playing = usePlayback(controller, (s) => s.playing);
  const speed = usePlayback(controller, (s) => s.speed);
  const clock = usePlayback(controller, (s) => Math.floor(s.t));
  const currentLap = usePlayback(controller, (s) => lapAtTime(laps, s.t) ?? 0);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-2">
        <button type="button" className={btn} onClick={() => controller.seekBy(-SEEK_STEP_S)} aria-label={`Back ${SEEK_STEP_S} seconds`}>
          <span aria-hidden="true">&minus;{SEEK_STEP_S} s</span>
        </button>
        <button
          type="button"
          className="t-fast inline-flex min-h-9 min-w-24 items-center justify-center rounded-full bg-accent px-4 text-sm font-bold text-accent-fg hover:bg-accent-hover"
          onClick={() => controller.toggle()}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className={btn} onClick={() => controller.seekBy(SEEK_STEP_S)} aria-label={`Forward ${SEEK_STEP_S} seconds`}>
          <span aria-hidden="true">+{SEEK_STEP_S} s</span>
        </button>
      </div>

      <div role="group" aria-label="Playback speed" className="inline-flex items-center rounded-full bg-surface p-1">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            className={speedBtn}
            aria-pressed={speed === s}
            aria-label={`Speed ${s}x`}
            onClick={() => controller.setSpeed(s)}
          >
            {s}x
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-sm font-semibold">
        Jump to lap
        <select
          className="min-h-9 rounded-full bg-surface-2 px-3 text-sm font-semibold text-fg"
          value={currentLap || ""}
          onChange={(e) => {
            const target = laps.find((l) => l.lap === Number(e.target.value));
            if (target) controller.seek(target.t);
          }}
        >
          {currentLap === 0 && <option value="">Lap</option>}
          {laps.map((l) => (
            <option key={l.lap} value={l.lap}>
              {l.lap}
            </option>
          ))}
        </select>
      </label>

      <p className="timing ml-auto text-sm font-bold">
        <span className="sr-only">Race time </span>
        {formatClock(clock)} <span className="text-muted">/ {formatClock(duration)}</span>
        {totalLaps ? (
          <span className="ml-3">
            Lap {currentLap || 1}
            <span className="text-muted"> / {totalLaps}</span>
          </span>
        ) : null}
      </p>
    </div>
  );
}
