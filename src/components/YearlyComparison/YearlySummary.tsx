'use client';

import type { ReactNode } from 'react';

/** Detail table under a comparison figure. Also used by the offer, freelancer and business form screens. */
export interface DetailRow {
  label: ReactNode;
  values: ReactNode[];
  strong?: boolean;
}

export default function DetailTable({ columns, rows, best }: {
  columns: ReactNode[];
  rows: DetailRow[];
  best?: number; // highlighted column
}) {
  const tint = (i: number) => (i === best ? 'bg-primary-50' : '');
  // Phones: the row label sits on its own line, so every number column stays side by side.
  // Each row is its own grid; one shared minimum width keeps the columns aligned.
  const longest = Math.max(1, ...rows.flatMap((row) => row.values.map((v) => (typeof v === 'string' ? v.length : 0))));
  const grid = { gridTemplateColumns: `repeat(${columns.length}, minmax(${(longest * 0.64).toFixed(2)}em, 1fr))` }; // 0.64em = one IBM Plex Mono character
  return (
    <div>
      <h4 className="eyebrow mb-2">Bảng chi tiết</h4>
      <div className="overflow-x-auto">
        <table className="block w-full text-[11px] text-primary-700 sm:table sm:text-sm">
          <thead className="block sm:table-header-group">
            <tr className="grid gap-x-1 border-b-2 border-primary-700 sm:table-row" style={grid}>
              <td className="hidden sm:table-cell" />
              {columns.map((column, i) => (
                <th key={i} scope="col" className={`py-2 text-right align-bottom sm:px-2 font-semibold ${tint(i)}`}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {rows.map((row, r) => (
              <tr key={r} className="grid gap-x-1 border-b border-line sm:table-row" style={grid}>
                <th scope="row" className={`col-span-full pt-2 text-left text-xs sm:py-2 sm:pr-2 sm:text-sm ${row.strong ? 'font-semibold' : 'font-normal text-primary-500'}`}>
                  {row.label}
                </th>
                {row.values.map((value, i) => (
                  <td key={i} className={`font-data whitespace-nowrap py-1 text-right sm:px-2 sm:py-2 ${row.strong ? 'font-semibold' : ''} ${tint(i)}`}>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
