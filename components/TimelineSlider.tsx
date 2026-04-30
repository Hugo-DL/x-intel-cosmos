"use client";

function formatRangeLabel(fromIso: string, toIso: string): string {
  const from = new Date(fromIso);
  const to = new Date(toIso);
  const fromLabel = from.toLocaleString(undefined, { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const toLabel = to.toLocaleString(undefined, { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  return `${fromLabel} → ${toLabel}`;
}

export function TimelineSlider({
  fromIso,
  toIso,
  hourIndex,
  maxHourIndex,
  windowDays,
  playing,
  onChangeHourIndex,
  onTogglePlay,
  onChangeWindowDays,
}: {
  fromIso: string;
  toIso: string;
  hourIndex: number;
  maxHourIndex: number;
  windowDays: 1 | 3 | 7;
  playing: boolean;
  onChangeHourIndex: (next: number) => void;
  onTogglePlay: () => void;
  onChangeWindowDays: (next: 1 | 3 | 7) => void;
}) {
  return (
    <div className="w-full rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md px-4 py-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white hover:bg-white/10"
          >
            {playing ? "Pause" : "Play"}
          </button>

          <div className="text-sm font-medium text-white/90">{formatRangeLabel(fromIso, toIso)}</div>
        </div>

        <div className="flex items-center gap-2">
          {[1, 3, 7].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onChangeWindowDays(d as 1 | 3 | 7)}
              className={[
                "rounded-full px-3 py-1 text-xs transition-colors",
                windowDays === d ? "bg-white/15 text-white" : "bg-white/5 text-white/70 hover:text-white hover:bg-white/10",
              ].join(" ")}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={maxHourIndex}
          value={hourIndex}
          onChange={(e) => onChangeHourIndex(Number(e.target.value))}
          className="w-full accent-white"
        />
        <div className="w-14 text-right text-xs tabular-nums text-white/60">{hourIndex}h</div>
      </div>
    </div>
  );
}

