// Shared comparison figure drawn with plain CSS, so it renders in static HTML. No client code.
import type { CSSProperties, ReactNode } from 'react';
import { formatNumber } from '@/lib/taxCalculator';

export interface BarRow {
  label: string;
  note?: ReactNode; // one small line under the label
  segments: { key: string; value: number; pending?: boolean }[]; // value >= 0; pending = not certain yet
  value?: number; // printed number, default = sum of segments
  delta?: number; // signed difference against the reference row
  emphasis?: boolean; // the row the verdict talks about
}

// Fixed order; the colour follows the legend position, not the position inside a row
const COLORS = ['bg-primary-600', 'bg-primary-400', 'bg-seal', 'bg-primary-200'];

const STRIPES: CSSProperties = {
  backgroundColor: '#fff',
  backgroundImage: 'repeating-linear-gradient(45deg, #5D7089 0 2px, transparent 2px 5px)',
};

const dong = (value: number) => `${formatNumber(value)} đ`;
const total = (row: BarRow) => row.segments.reduce((sum, s) => sum + s.value, 0);

export function CompareBars({ caption, rows, legend, format = dong, better, marker, max }: {
  caption: string;
  rows: BarRow[];
  legend?: { key: string; label: string }[]; // required when a row has several segments
  format?: (n: number) => string;
  better?: 'higher' | 'lower'; // required with delta: picks rise or seal
  marker?: { value: number; label: string };
  max?: number;
}) {
  const scale = max ?? Math.max(0, marker?.value ?? 0, ...rows.map(total));
  const percent = (value: number) => (scale > 0 ? Math.min(100, (value / scale) * 100) : 0);
  const hasEmphasis = rows.some((r) => r.emphasis);
  const isPending = (key: string) => rows.some((r) => r.segments.some((s) => s.key === key && s.pending));
  const colorOf = (key: string, row: BarRow) => {
    if (!legend) return hasEmphasis && !row.emphasis ? 'bg-primary-300' : COLORS[0];
    return COLORS[Math.max(0, legend.findIndex((l) => l.key === key)) % COLORS.length];
  };

  // Layout follows the width of the figure itself, so it also works inside a narrow card
  return (
    <figure className="w-full min-w-0 text-primary-700 [container-type:inline-size]">
      <figcaption className="sr-only">{caption}</figcaption>
      {(legend || marker) && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {legend?.map((l) => (
            <li key={l.key} className="flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 shrink-0 ${isPending(l.key) ? 'border border-primary-400' : colorOf(l.key, rows[0])}`}
                style={isPending(l.key) ? STRIPES : undefined}
              />
              <span>{l.label}</span>
            </li>
          ))}
          {marker && (
            <li className="flex min-w-0 items-center gap-1.5">
              <span aria-hidden="true" className="h-3 shrink-0 border-l-[1.5px] border-dashed border-primary-400" />
              <span className="font-data">{`${marker.label}: ${format(marker.value)}`}</span>
            </li>
          )}
        </ul>
      )}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-y-3 [@container(min-width:32rem)]:grid-cols-[minmax(7rem,14rem)_minmax(6rem,1fr)_auto] [@container(min-width:32rem)]:gap-x-4">
        {rows.map((row, i) => {
          const shown = row.segments.filter((s) => s.value > 0);
          const name = (key: string) => legend?.find((l) => l.key === key)?.label ?? row.label;
          return (
            <li
              key={`${row.label}-${i}`}
              className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 [@container(min-width:32rem)]:col-span-3 [@container(min-width:32rem)]:grid [@container(min-width:32rem)]:items-center [@container(min-width:32rem)]:[grid-template-columns:subgrid]"
            >
              <div className="min-w-0 flex-1 basis-24 break-words">
                <p className={`text-sm leading-5 ${row.emphasis ? 'font-semibold' : 'font-medium'}`}>{row.label}</p>
                {row.note && <p className="text-xs text-primary-400">{row.note}</p>}
              </div>
              <div className="ml-auto max-w-full text-right [@container(min-width:32rem)]:col-start-3 [@container(min-width:32rem)]:row-start-1">
                <p className={`font-data text-sm leading-5 ${row.emphasis ? 'font-semibold' : ''}`}>
                  {format(row.value ?? total(row))}
                </p>
                {row.delta !== undefined && (
                  <p
                    className={`font-data text-xs ${
                      row.delta === 0
                        ? 'text-primary-400'
                        : !better
                          ? ''
                          : (row.delta > 0) === (better === 'higher')
                            ? 'font-semibold text-rise'
                            : 'font-semibold text-seal'
                    }`}
                  >
                    {row.delta === 0 ? 'bằng nhau' : `${row.delta > 0 ? '▲ +' : '▼ −'}${format(Math.abs(row.delta))}`}
                  </p>
                )}
                {row.segments.length > 1 && (
                  <p className="sr-only">{shown.map((s) => `${name(s.key)}: ${format(s.value)}`).join('; ')}</p>
                )}
              </div>
              <div
                aria-hidden="true"
                className={`relative flex w-full min-w-0 gap-0.5 [@container(min-width:32rem)]:col-start-2 [@container(min-width:32rem)]:row-start-1 ${
                  row.segments.length > 1 ? 'h-3.5' : 'h-2.5'
                }`}
              >
                {shown.map((s, j) => (
                  <span
                    key={s.key}
                    title={`${name(s.key)}: ${format(s.value)}`}
                    className={`h-full min-w-[2px] ${j === shown.length - 1 ? 'rounded-r' : ''} ${
                      s.pending ? 'box-border border border-primary-400' : colorOf(s.key, row)
                    }`}
                    style={{ width: `${percent(s.value)}%`, ...(s.pending ? STRIPES : null) }}
                  />
                ))}
                {marker && (
                  <span
                    className="absolute -inset-y-1.5 border-l-[1.5px] border-dashed border-primary-400"
                    style={{ left: `${percent(marker.value)}%` }}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

export function Verdict({ children, why }: { children: ReactNode; why?: ReactNode }) {
  return (
    <div aria-live="polite" className="rounded-[10px] border-2 border-primary-700 bg-white p-4 text-primary-700 sm:p-6">
      <p className="eyebrow mb-1">Kết luận</p>
      <div className="break-words text-lg font-semibold leading-snug sm:text-2xl">{children}</div>
      {why && <div className="mt-2 text-sm text-primary-500">{why}</div>}
    </div>
  );
}
