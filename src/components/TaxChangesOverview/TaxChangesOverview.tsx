'use client';

// Tab "Nay ⇄ 2027": mọi sắc thuế, nay và sắp tới, lấy từ sổ thay đổi lawChanges.ts
import { useState } from 'react';
import LawStatus, { LawPending } from '@/components/LawStatus';
import { useToday } from '@/hooks/useToday';
import { Sources } from '@/components/OtherTaxes/fields';
import {
  LAW_CHANGES,
  LAW_CHANGE_TAX_LABELS,
  LAW_DRAFTS,
  LAW_UNCHANGED_2027,
  formatViDate,
  parseLocalDate,
  type LawChangeItem,
  type LawChangeTax,
} from '@/lib/lawChanges';

const UPCOMING_FROM = '2026-11-01';

const columns = 'grid grid-cols-1 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)] gap-x-4 gap-y-1';
const mobileLabel = 'md:sr-only text-xs text-primary-400 mr-1';

const NO_CALCULATOR = [
  'Thuế tài nguyên: sản lượng × giá tính thuế × thuế suất.',
  'Thuế sử dụng đất nông nghiệp: miễn đến hết 31/12/2030.',
  'Lệ phí môn bài: đã bỏ từ 01/01/2026.',
];

/** False once the day after item.until has started; true before mount (static export) */
const stillOpen = (item: LawChangeItem, today: Date | null) =>
  !today || !item.until || new Date(today.getFullYear(), today.getMonth(), today.getDate()) <= parseLocalDate(item.until);

function ChangeRow({ item }: { item: LawChangeItem }) {
  return (
    <li className={`${columns} px-4 sm:px-6 py-4 text-sm break-words`}>
      <div>
        <p className="font-semibold text-primary-700">{item.label}</p>
        <p className="text-xs text-primary-400">{LAW_CHANGE_TAX_LABELS[item.tax]}</p>
      </div>
      <p className="font-data text-[13px] text-primary-500">
        <span className={mobileLabel}>Trước:</span> {item.before}
      </p>
      <p className="font-data text-[13px] font-semibold text-primary-700">
        <span className={mobileLabel}>Sau:</span> {item.after}
        <LawPending item={item} />
      </p>
      <div>
        <p className="text-xs text-primary-500">
          <span className={mobileLabel}>Ai bị ảnh hưởng:</span> {item.affects}
        </p>
        {item.tab && (
          <a
            href={`#${item.tab}`}
            className="inline-flex items-center min-h-[44px] md:min-h-[32px] text-xs font-semibold text-primary-600 underline underline-offset-4 hover:text-primary-700"
            aria-label={`Tính thử: ${item.label}`}
          >
            Tính thử
          </a>
        )}
      </div>
    </li>
  );
}

function FilterButton({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`px-3 py-2 min-h-[44px] rounded-lg border text-sm font-medium transition-colors ${
        pressed
          ? 'border-primary-600 bg-primary-600 text-white'
          : 'border-line bg-white text-primary-600 hover:border-primary-300'
      }`}
    >
      {children}
    </button>
  );
}

export default function TaxChangesOverview() {
  const [tax, setTax] = useState<LawChangeTax | 'all'>('all');
  const [showPast, setShowPast] = useState(false);
  const today = useToday();

  const period = LAW_CHANGES.filter((g) => showPast || g.effective >= UPCOMING_FROM || (g.until ?? '') >= UPCOMING_FROM);
  const taxes = (Object.keys(LAW_CHANGE_TAX_LABELS) as LawChangeTax[]).filter(
    (key) => key === tax || period.some((g) => g.items.some((i) => i.tax === key))
  );
  const groups = period
    .map((g) => ({ ...g, items: g.items.filter((i) => tax === 'all' || i.tax === tax) }))
    .filter((g) => g.items.length > 0);
  const sources = Array.from(new Set(groups.flatMap((g) => g.items.flatMap((i) => (i.basis ? [i.basis] : [])))));

  return (
    <div className="card p-0 overflow-hidden">
      <div className="px-4 sm:px-6 py-5 border-b border-line">
        <p className="eyebrow mb-2">Sổ thay đổi</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-primary-700">Thuế nào đổi, đổi bao nhiêu</h2>
        <p className="text-sm text-primary-500 mt-1 mb-4">
          Từng mốc hiệu lực, mức trước và sau, ai bị ảnh hưởng. Bấm "Tính thử" để mở công cụ tính tương ứng.
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo sắc thuế">
          <FilterButton pressed={tax === 'all'} onClick={() => setTax('all')}>Tất cả</FilterButton>
          {taxes.map((key) => (
            <FilterButton key={key} pressed={tax === key} onClick={() => setTax(key)}>
              {LAW_CHANGE_TAX_LABELS[key]}
            </FilterButton>
          ))}
        </div>
        <div className="mt-3">
          <FilterButton pressed={showPast} onClick={() => setShowPast(!showPast)}>
            Xem cả thay đổi đã áp dụng năm 2026
          </FilterButton>
        </div>
      </div>

      <div className={`${columns} max-md:hidden px-6 py-2 border-b border-line eyebrow`} aria-hidden="true">
        <span>Khoản mục</span>
        <span>Trước</span>
        <span>Sau</span>
        <span>Ai bị ảnh hưởng</span>
      </div>

      {groups.length === 0 && (
        <p className="px-4 sm:px-6 py-6 text-sm text-primary-500">Không có thay đổi nào khớp bộ lọc.</p>
      )}
      {groups.map((group) => (
        <section key={group.effective} aria-label={`Từ ${formatViDate(group.effective)}`}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 sm:px-6 py-3 border-y border-line bg-primary-50/50">
            <h3 className="stamp">Từ {formatViDate(group.effective)}</h3>
            <LawStatus group={group} />
            <span className="text-xs text-primary-400">{group.note}</span>
          </div>
          <ul className="divide-y divide-line">
            {group.items.map((item) => <ChangeRow key={item.label} item={item} />)}
          </ul>
        </section>
      ))}

      <div className="px-4 sm:px-6 py-5 border-t border-line space-y-6">
        <section>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <h3 className="font-bold text-primary-700">Dự thảo, chưa ban hành</h3>
            <span className="stamp stamp-flat">Dự thảo</span>
          </div>
          <ul className="space-y-3">
            {LAW_DRAFTS.filter((d) => stillOpen(d, today)).map((d) => (
              <li key={d.label} className="text-sm text-primary-500">
                <span className="font-semibold text-primary-700">{d.label}:</span> {d.before}{' '}
                <span aria-hidden>→</span> {d.after}. {d.affects}.
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="font-bold text-primary-700 mb-2">Không đổi từ 01/01/2027</h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-primary-500">
            {LAW_UNCHANGED_2027.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </section>

        <section>
          <h3 className="font-bold text-primary-700 mb-2">Chưa có công cụ tính</h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-primary-500">
            {NO_CALCULATOR.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </section>

        <Sources items={sources} />
      </div>
    </div>
  );
}
