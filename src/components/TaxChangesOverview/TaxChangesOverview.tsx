'use client';

// Tab "2026 ⇄ 2027": money verdict, same-item extras, before/after figures, then the full ledger
import { useState } from 'react';
import LawStatus, { LawPending } from '@/components/LawStatus';
import { useToday } from '@/hooks/useToday';
import { Sources } from '@/components/OtherTaxes/fields';
import { CompareBars, Verdict } from '@/components/ui/CompareBars';
import { formatNumber } from '@/lib/taxCalculator';
import { toolHref } from '@/lib/toolPages';
import {
  HIGHLIGHTS_2027,
  SAME_ITEM_EXTRAS_2027,
  WALLET_DEFAULTS,
  computeWallet,
  type Highlight,
} from '@/lib/wallet2027';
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

// The 2027 wave starts with the fuel change of 01/11/2026; fixed, not relative to today
const WAVE_FROM = '2026-11-01';
// Only the big wave is open by default, the other dates fold to one line
const OPEN_GROUP = '2027-01-01';

const columns = 'grid grid-cols-1 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)] gap-x-4 gap-y-1';
const mobileLabel = 'md:sr-only text-xs text-primary-400 mr-1';

const WALLET = computeWallet(WALLET_DEFAULTS);
// Fuel stamp and its expiry come from the ledger row, so both disappear together
const FUEL_EPT = LAW_CHANGES.flatMap((g) => g.items).find((i) => i.label === 'Bảo vệ môi trường: xăng')!;

const linkClass = 'inline-flex items-center min-h-[44px] md:min-h-[32px] text-xs font-semibold text-primary-600 underline underline-offset-4 hover:text-primary-700';

// display:flex drops the native disclosure marker, so draw it
const foldClass = "flex min-h-[44px] cursor-pointer items-center gap-2 font-bold text-primary-700 before:text-primary-500 before:content-['▸'] [[open]>&]:before:content-['▾']";

const NO_CALCULATOR = [
  'Thuế tài nguyên: sản lượng × giá tính thuế × thuế suất.',
  'Thuế sử dụng đất nông nghiệp: miễn đến hết 31/12/2030.',
  'Lệ phí môn bài: đã bỏ từ 01/01/2026.',
];

/** False once the day after item.until has started; true before mount (static export) */
const stillOpen = (item: Pick<LawChangeItem, 'until'>, today: Date | null) =>
  !today || !item.until || new Date(today.getFullYear(), today.getMonth(), today.getDate()) <= parseLocalDate(item.until);

function ChangeRow({ item }: { item: LawChangeItem }) {
  return (
    <li className={`${columns} px-4 sm:px-6 py-2.5 md:py-4 text-sm break-words`}>
      <div>
        <p className="font-semibold text-primary-700">{item.label}</p>
        <p className="max-md:hidden text-xs text-primary-400">{LAW_CHANGE_TAX_LABELS[item.tax]}</p>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-1.5 md:contents font-data text-[13px]">
        <p className="text-primary-500">
          <span className="sr-only">Trước: </span>{item.before}
        </p>
        <p className="font-semibold text-primary-700">
          <span aria-hidden="true" className="md:hidden">→ </span>
          <span className="sr-only">Sau: </span>{item.after}
          <LawPending item={item} />
        </p>
      </div>
      <div className="flex items-center gap-3 md:block">
        <p className="min-w-0 flex-1 text-xs text-primary-500">
          <span className="sr-only">Ai bị ảnh hưởng: </span>{item.affects}
        </p>
        {item.tab && (
          <a href={toolHref(item.tab)} className={`${linkClass} shrink-0`} aria-label={`Tính thử: ${item.label}`}>
            Tính thử
          </a>
        )}
      </div>
    </li>
  );
}

const formatUnit = (unit: string) => (n: number) =>
  unit === '%' ? `${n.toLocaleString('vi-VN')}%` : `${formatNumber(n)} ${unit}`;

/** One before/after pair; the 2027 bar is striped while it still awaits a resolution */
function HighlightCard({ item, today }: { item: Highlight; today: Date | null }) {
  const pending = !!item.pending && stillOpen(FUEL_EPT, today);
  const format = item.key === 'fuel-vat' ? (n: number) => (n === 0 ? 'không thu' : `${n}%`) : formatUnit(item.unit);
  return (
    <li className="card min-w-0 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-sm font-bold text-primary-700">{item.label}</h3>
        <a href={toolHref(item.tab)} className={`${linkClass} shrink-0 -mt-3 md:-mt-1.5`} aria-label={`Mở công cụ: ${item.label}`}>
          Mở công cụ
        </a>
      </div>
      <p className="text-xs text-primary-400 mb-2">
        {item.affects}
        {pending && <LawPending item={FUEL_EPT} />}
      </p>
      <CompareBars
        caption={item.label}
        format={format}
        legend={pending ? [{ key: 'value', label: 'Mức theo luật, chờ nghị quyết' }] : undefined}
        rows={[
          { label: 'Cuối 2026', segments: [{ key: 'value', value: item.before }] },
          { label: 'Từ 2027', emphasis: true, segments: [{ key: 'value', value: item.after, pending }] },
        ]}
      />
    </li>
  );
}

/** Verdict in money, the same-item price list and the eight pairs */
function Summary({ today }: { today: Date | null }) {
  const million = WALLET_DEFAULTS.vatSpending / 1_000_000;
  const pending = stillOpen(FUEL_EPT, today) ? Math.abs(WALLET.fuelPendingYearly) : 0;
  return (
    <>
      <Verdict
        why={
          <>
            Giả định giá trước thuế không đổi và người bán tính đủ thuế mới vào giá.
            <a
              href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/`}
              className="flex w-fit items-center min-h-[44px] font-semibold text-primary-700 underline underline-offset-4"
            >
              Tính theo số của bạn
            </a>
          </>
        }
      >
        Đổ {WALLET_DEFAULTS.fuelLiters} lít xăng và tiêu {million} triệu đồng hàng chịu GTGT 8% mỗi tháng: cả năm 2027
        chi thêm {`${formatNumber(Math.abs(WALLET.yearlyTotal))}\u00a0đ`}
        {pending > 0 ? `, trong đó ${formatNumber(pending)}\u00a0đ còn chờ nghị quyết.` : '.'}
      </Verdict>

      <section className="card p-4 sm:p-6">
        <h2 className="font-bold text-primary-700 mb-3">Cùng món đồ, từ 01/01/2027 trả thêm</h2>
        <ul className="grid gap-x-10 gap-y-2 md:grid-cols-2">
          {SAME_ITEM_EXTRAS_2027.map((item) => (
            <li key={item.key} className="leader-row text-sm">
              <span className="leader-label text-primary-600">
                {item.label} <span className="text-primary-400 whitespace-nowrap">{formatNumber(item.price)} đ</span>
              </span>
              <span className="leader-dots" aria-hidden="true" />
              <span className="font-data font-semibold text-seal whitespace-nowrap">+{formatNumber(item.extra)} đ</span>
            </li>
          ))}
        </ul>
      </section>

      <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2" aria-label="Trước và sau, từng khoản">
        {HIGHLIGHTS_2027.map((item) => <HighlightCard key={item.key} item={item} today={today} />)}
      </ul>
    </>
  );
}

function FilterButton({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`shrink-0 px-3 py-2 min-h-[44px] rounded-lg border text-sm font-medium transition-colors ${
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

  const period = LAW_CHANGES.filter((g) => showPast || g.effective >= WAVE_FROM || (g.until ?? '') >= WAVE_FROM);
  const taxes = (Object.keys(LAW_CHANGE_TAX_LABELS) as LawChangeTax[]).filter(
    (key) => key === tax || period.some((g) => g.items.some((i) => i.tax === key))
  );
  const groups = period
    .map((g) => ({ ...g, items: g.items.filter((i) => tax === 'all' || i.tax === tax) }))
    .filter((g) => g.items.length > 0);
  const sources = Array.from(new Set(groups.flatMap((g) => g.items.flatMap((i) => (i.basis ? [i.basis] : [])))));

  return (
    <div className="space-y-4 sm:space-y-6">
      <Summary today={today} />

      <div className="card p-0 overflow-hidden">
      <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-line">
        <p className="eyebrow mb-2">Sổ thay đổi</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-primary-700">Thuế nào đổi, đổi bao nhiêu</h2>
        <p className="text-sm text-primary-500 mt-1 mb-4">
          Từng mốc hiệu lực, mức trước và sau, ai bị ảnh hưởng. Chạm vào một mốc để mở.
        </p>
        <div className="flex gap-2 max-sm:overflow-x-auto max-sm:pb-1 sm:flex-wrap" role="group" aria-label="Lọc theo sắc thuế">
          <FilterButton pressed={tax === 'all'} onClick={() => setTax('all')}>Tất cả</FilterButton>
          {taxes.map((key) => (
            <FilterButton key={key} pressed={tax === key} onClick={() => setTax(key)}>
              {LAW_CHANGE_TAX_LABELS[key]}
            </FilterButton>
          ))}
        </div>
        <div className="mt-3">
          <FilterButton pressed={showPast} onClick={() => setShowPast(!showPast)}>
            Xem cả các mốc trước 01/11/2026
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
        // Keyed by filter so that choosing a tax opens every matching group
        <details
          key={`${group.effective}-${tax}`}
          open={tax !== 'all' || group.effective === OPEN_GROUP}
          className="group border-t border-line"
          aria-label={`Từ ${formatViDate(group.effective)}`}
        >
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-3 px-4 sm:px-6 py-2 bg-primary-50/50 [&::-webkit-details-marker]:hidden">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="stamp">Từ {formatViDate(group.effective)}</h3>
              <LawStatus group={group} />
              <span className="text-xs text-primary-400 max-sm:hidden">{group.note}</span>
            </div>
            <span className="shrink-0 text-xs text-primary-500 whitespace-nowrap">{group.items.length} khoản</span>
            <span aria-hidden="true" className="shrink-0 text-primary-500 transition-transform group-open:rotate-180">▾</span>
          </summary>
          <p className="sm:hidden px-4 pt-2 text-xs text-primary-400">{group.note}</p>
          <ul className="divide-y divide-line">
            {group.items.map((item) => <ChangeRow key={item.label} item={item} />)}
          </ul>
        </details>
      ))}

      <div className="px-4 sm:px-6 py-4 sm:py-5 border-t border-line space-y-2">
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

        <details>
          <summary className={foldClass}>Không đổi từ 01/01/2027</summary>
          <ul className="list-disc pl-5 space-y-1 text-sm text-primary-500">
            {LAW_UNCHANGED_2027.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </details>

        <details>
          <summary className={foldClass}>Chưa có công cụ tính</summary>
          <ul className="list-disc pl-5 space-y-1 text-sm text-primary-500">
            {NO_CALCULATOR.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </details>

        <details>
          <summary className={foldClass}>Căn cứ pháp lý của các mốc trên</summary>
          <Sources items={sources} />
        </details>
      </div>
      </div>
    </div>
  );
}
