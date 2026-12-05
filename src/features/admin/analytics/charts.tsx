'use client';

import { useState } from 'react';

/**
 * Single-series column chart (one measure per chart — never two y-scales).
 * Thin bars with a 2px gap, rounded data-end, recessive baseline and max label,
 * hover/tap tooltip with a hit area the full column height, keyboard focusable.
 */
export function ColumnChart({
  data,
  color = 'var(--color-brand-600)',
  height = 120,
  label,
  tickEvery = 1,
}: {
  /** x = stable key, label = what people read (already formatted on the server), y = value */
  data: { x: string; label: string; y: number }[];
  color?: string;
  height?: number;
  label: string;
  tickEvery?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.y));
  const total = data.reduce((s, d) => s + d.y, 0);
  const hovered = active === null ? null : data[active];

  return (
    <figure className="relative">
      <figcaption className="sr-only">{label}</figcaption>
      <div className="mb-1 flex items-baseline justify-between text-xs text-muted">
        <span>{max}</span>
        <span aria-live="polite" className="min-h-4 font-medium text-ink">
          {hovered ? `${hovered.label} · ${hovered.y}` : `Σ ${total}`}
        </span>
      </div>
      <div
        role="img"
        aria-label={`${label}: ${data.map((d) => `${d.label} ${d.y}`).join(', ')}`}
        className="flex items-end border-b border-slate-300"
        style={{ height, gap: 2 }}
        onMouseLeave={() => setActive(null)}
      >
        {data.map((d, i) => (
          <button
            key={d.x}
            type="button"
            tabIndex={0}
            aria-label={`${d.label}: ${d.y}`}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            className="group flex h-full min-w-0 flex-1 cursor-default items-end focus:outline-none"
          >
            <span
              className="block w-full rounded-t-[4px] transition-opacity"
              style={{
                height: d.y === 0 ? 1 : `${Math.max((d.y / max) * 100, 2)}%`,
                background: d.y === 0 ? 'var(--color-line)' : color,
                opacity: active === null || active === i ? 1 : 0.45,
              }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1 flex text-[10px] text-muted" style={{ gap: 2 }} aria-hidden>
        {data.map((d, i) => (
          <span key={d.x} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center">
            {i % tickEvery === 0 ? d.label : ''}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Small inline magnitude bar for table rows (the number is always printed next to it). */
export function Meter({ value, max, tone = 'brand' }: { value: number; max: number; tone?: 'brand' | 'blue' }) {
  const w = max > 0 ? Math.max((value / max) * 100, value > 0 ? 3 : 0) : 0;
  return (
    <span aria-hidden className="block h-1.5 w-full rounded-full bg-slate-100">
      <span className="block h-1.5 rounded-full" style={{ width: `${w}%`, background: tone === 'brand' ? 'var(--color-brand-600)' : 'var(--color-series-calls)' }} />
    </span>
  );
}
