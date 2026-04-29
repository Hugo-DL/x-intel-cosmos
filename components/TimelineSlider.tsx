"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { DateRange } from "@/lib/types";

function dateToNumber(date: string) {
  return new Date(`${date}T00:00:00.000Z`).getTime();
}

function numberToDate(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

export default function TimelineSlider(props: {
  dateRange: DateRange;
  cursorDate: string;
  onCursorDate: (date: string) => void;
  windowDays: 1 | 3 | 7;
  onWindowDays: (days: 1 | 3 | 7) => void;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const playTimerRef = useRef<number | null>(null);

  const minMs = useMemo(() => dateToNumber(props.dateRange.minDate), [props.dateRange.minDate]);
  const maxMs = useMemo(() => dateToNumber(props.dateRange.maxDate), [props.dateRange.maxDate]);
  const valueMs = useMemo(() => dateToNumber(props.cursorDate), [props.cursorDate]);

  useEffect(() => {
    if (!isPlaying) return;

    playTimerRef.current = window.setInterval(() => {
      const next = Math.min(maxMs, valueMs + 60 * 60 * 1000); // +1 hour
      props.onCursorDate(numberToDate(next));
    }, 500);

    return () => {
      if (playTimerRef.current) window.clearInterval(playTimerRef.current);
    };
  }, [isPlaying, maxMs, props, valueMs]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-medium">
          {props.dateRange.minDate} → {props.dateRange.maxDate}
        </div>

        <div className="flex items-center gap-2">
          {[1, 3, 7].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => props.onWindowDays(days as 1 | 3 | 7)}
              className={[
                "rounded-full px-3 py-1 text-xs transition",
                props.windowDays === days ? "bg-white/10 text-white" : "bg-transparent text-white/70 hover:bg-white/5",
              ].join(" ")}
            >
              {days}d
            </button>
          ))}

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs text-white/80 hover:bg-white/5"
          >
            {isPlaying ? "Pause" : "Play"}
          </button>
        </div>
      </div>

      <input
        type="range"
        min={minMs}
        max={maxMs}
        value={valueMs}
        step={60 * 60 * 1000} // hour steps
        onChange={(e) => props.onCursorDate(numberToDate(Number(e.target.value)))}
        className="w-full accent-white"
      />
    </div>
  );
}

