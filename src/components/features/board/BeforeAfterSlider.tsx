"use client";

import { useState } from "react";

export interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeAlt: string;
  afterAlt: string;
  daysLabel: string;
}

/**
 * Signature proof-of-fix control: reveals before/after photos with a range slider.
 * Keyboard and screen-reader accessible via the underlying native range input.
 */
export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeAlt,
  afterAlt,
  daysLabel,
}: BeforeAfterSliderProps) {
  const [percent, setPercent] = useState(50);

  return (
    <div className="surface-card flex flex-col gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[var(--text-h3)] font-bold">Before &amp; after</h2>
        <span className="font-mono-num text-[var(--text-xs)] font-semibold text-[var(--text-muted)]">
          {daysLabel}
        </span>
      </div>

      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface-subtle)] select-none">
        {/* After (underlay) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterUrl}
          alt={afterAlt}
          width={800}
          height={500}
          className="h-full w-full object-cover"
        />

        {/* Before (clipped overlay) */}
        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeUrl}
            alt={beforeAlt}
            width={800}
            height={500}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Divider line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
          style={{ insetInlineStart: `${percent}%` }}
        />

        <span className="pointer-events-none absolute start-2.5 top-2.5 rounded-[var(--radius-pill)] bg-black/65 px-2.5 py-0.5 text-[var(--text-xs)] font-semibold text-white">
          Before
        </span>
        <span className="pointer-events-none absolute end-2.5 top-2.5 rounded-[var(--radius-pill)] bg-black/65 px-2.5 py-0.5 text-[var(--text-xs)] font-semibold text-white">
          After
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="before-after-range"
          className="text-[var(--text-xs)] font-medium text-[var(--text-muted)]"
        >
          Slide to compare before and after photos
        </label>
        <input
          id="before-after-range"
          type="range"
          min={0}
          max={100}
          value={percent}
          onChange={(e) => setPercent(Number(e.target.value))}
          className="w-full accent-[var(--brand)]"
        />
      </div>
    </div>
  );
}
