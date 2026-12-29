'use client';

// Home hero: "your wallet in 2027" as a paper pay slip. The result does not depend on today, so it is in the static HTML.
import { useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import LawStatus from '@/components/LawStatus';
import { CompareBars } from '@/components/ui/CompareBars';
import { FUEL_SCENARIOS } from '@/lib/environmentTaxCalculator';
import { formatViDate } from '@/lib/lawChanges';
import { LAW_VERIFIED } from '@/lib/site';
import { formatNumber } from '@/lib/taxCalculator';
import { toolPath } from '@/lib/toolPages';
import {
  computeWallet,
  FUEL_DEFAULT_PRICE,
  HIGHLIGHTS_2027,
  WALLET_DEFAULTS,
  type WalletInput,
  type WalletSource,
} from '@/lib/wallet2027';
import { parseCurrencyInput } from '@/utils/inputSanitizers';

type NumberKey = Exclude<keyof WalletInput, 'fuelItem' | 'scenario'>;

const MAX: Record<NumberKey, number> = {
  gross: 10_000_000_000,
  dependents: 10,
  fuelLiters: 2_000,
  fuelPrice: 100_000,
  vatSpending: 1_000_000_000,
  beerCans: 3_000,
  beerPrice: 10_000_000,
  softDrinks: 3_000,
  softDrinkPrice: 10_000_000,
  cigarettePacks: 3_000,
  cigarettePrice: 10_000_000,
};

const SOURCE_LABEL: Record<WalletSource, string> = {
  fuel: 'Xăng',
  vat: 'GTGT 8% lên 10%',
  beer: 'Bia',
  softDrink: 'Nước ngọt có đường',
  cigarette: 'Thuốc lá',
  salary: 'Lương thực nhận',
};

const SCENARIO_BUTTON = { law: 'Theo luật', pa1: 'Phương án\u00a01', pa2: 'Phương án\u00a02' } as const;
const MIN_WAGE_2027 = HIGHLIGHTS_2027.find((h) => h.key === 'min-wage')!.after;

/** Signed amount with a real minus sign */
const money = (n: number) => `${n < 0 ? '−' : ''}${formatNumber(Math.abs(n))}`;
const dong = (n: number) => `${money(n)} đ`;

const INPUT = 'w-full min-w-0 h-12 rounded-md border border-primary-200 bg-white px-3 font-data font-semibold text-primary-700';
const LABEL = 'block text-sm font-medium leading-5 text-primary-500 mb-1';
const SUMMARY = 'cursor-pointer py-3 text-sm font-semibold text-primary-700';

export default function Wallet2027({ initial }: { initial?: Partial<WalletInput> }) {
  // Raw digit strings, so an emptied field stays empty while typing
  const [raw, setRaw] = useState<Record<NumberKey, string>>(() => {
    const start = { ...WALLET_DEFAULTS, ...initial };
    return Object.fromEntries(Object.keys(MAX).map((k) => [k, String(start[k as NumberKey])])) as Record<NumberKey, string>;
  });
  const [fuelItem, setFuelItem] = useState(initial?.fuelItem ?? WALLET_DEFAULTS.fuelItem);
  const [scenario, setScenario] = useState(initial?.scenario ?? WALLET_DEFAULTS.scenario);
  // Animate only after the user changed something, never on first paint
  const [touched, setTouched] = useState(false);

  const input: WalletInput = {
    ...(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Number(v) || 0])) as Record<NumberKey, number>),
    fuelItem,
    scenario,
  };
  const result = computeWallet(input);
  const { yearly, yearlyTotal: total, fuelPendingYearly: pending, phases, months } = result;

  const set = (key: NumberKey, value: string) => {
    // flushSync: commit at once so fast typing never loses a digit in a formatted field
    flushSync(() => {
      setTouched(true);
      setRaw((r) => ({ ...r, [key]: /\d/.test(value) ? String(parseCurrencyInput(value, { max: MAX[key] }).value) : '' }));
    });
  };

  const field = (key: NumberKey, label: ReactNode, opts: { big?: boolean; chips?: [number, string][] } = {}) => (
    <div className="min-w-0">
      <label htmlFor={`wallet-${key}`} className={LABEL}>
        {label}
      </label>
      <input
        id={`wallet-${key}`}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={raw[key] === '' ? '' : formatNumber(Number(raw[key]))}
        placeholder="0"
        onChange={(e) => set(key, e.target.value)}
        className={`${INPUT} ${opts.big ? 'h-[52px] text-2xl' : 'text-base'}`}
      />
      {opts.chips && (
        <div className="mt-2 hidden flex-wrap gap-2 lg:flex">
          {opts.chips.map(([value, text]) => (
            <button
              key={value}
              type="button"
              aria-pressed={input[key] === value}
              onClick={() => set(key, String(value))}
              className={`h-9 rounded-md border px-3 font-data text-sm transition-colors ${
                input[key] === value
                  ? 'border-primary-700 bg-primary-700 text-white'
                  : 'border-line bg-white text-primary-500 hover:border-primary-300'
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // ===== Slip rows =====
  const split = pending < 0;
  const rows = (Object.keys(SOURCE_LABEL) as WalletSource[])
    .filter((s) => yearly[s] !== 0)
    .sort((a, b) => Math.abs(yearly[b]) - Math.abs(yearly[a]))
    .map((s) => ({
      label: SOURCE_LABEL[s],
      value: yearly[s],
      segments:
        s === 'fuel' && split
          ? [
              { key: 'sure', value: Math.abs(yearly.fuel - pending) },
              { key: 'wait', value: Math.abs(pending), pending: true },
            ]
          : [{ key: 'sure', value: Math.abs(yearly[s]) }],
    }));

  const verdict =
    total < 0
      ? 'Cả năm 2027, ví bạn hụt'
      : total > 0
        ? 'Cả năm 2027, ví bạn dư thêm'
        : 'Với số bạn nhập, năm 2027 không làm ví bạn đổi.';
  // The verdict says which way it goes, so the headline number carries no sign
  const totalText = `${formatNumber(Math.abs(total))} đ`;
  const tone = total < 0 ? 'text-seal' : total > 0 ? 'text-rise' : 'text-primary-700';
  const current = FUEL_SCENARIOS.find((s) => s.id === scenario)!;

  return (
    <div className="grid grid-cols-1 gap-y-3 lg:grid-cols-12 lg:grid-rows-[auto_auto_1fr] lg:gap-x-10 lg:gap-y-6">
      <div className="min-w-0 lg:col-span-5">
        <h1 className="text-[30px] font-extrabold leading-9 tracking-tight text-primary-700 sm:text-4xl">
          <span className="font-data text-seal lg:block lg:text-8xl lg:leading-none">2027</span>
          <span className="lg:hidden">, </span>ví bạn đổi bao nhiêu?
        </h1>
        <p className="mt-3 hidden text-primary-500 sm:block">
          Nhập lương và vài khoản chi quen thuộc. Phép tính so cả năm 2027 với mức thuế, phí của ngày 31/12/2026.
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-primary-500 sm:mt-3">
          Áp dụng từ 01/01/2027 <span aria-hidden="true">·</span>
          <LawStatus group={{ effective: '2027-01-01' }} />
        </p>
      </div>

      <div className="min-w-0 space-y-2 lg:col-span-5 lg:space-y-4">
        {field('gross', 'Lương gộp mỗi tháng', {
          big: true,
          chips: [[15_000_000, '15tr'], [30_000_000, '30tr'], [60_000_000, '60tr'], [120_000_000, '120tr']],
        })}
        <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-1 lg:gap-4">
          {field('fuelLiters', 'Xăng (lít/tháng)', { chips: [[0, '0'], [15, '15'], [40, '40'], [80, '80']] })}
          {field('vatSpending', 'Chi tiêu chịu GTGT 8% (đ/tháng)', {
            chips: [[3_000_000, '3tr'], [5_000_000, '5tr'], [10_000_000, '10tr'], [20_000_000, '20tr']],
          })}
        </div>
      </div>

      {/* ===== The difference slip ===== */}
      <div className="min-w-0 self-start pr-1.5 lg:sticky lg:top-24 lg:col-span-7 lg:col-start-6 lg:row-span-3 lg:row-start-1 xl:col-span-6 xl:col-start-7">
        <section
          aria-labelledby="slip-title"
          className="relative mt-1 border-2 border-primary-700 bg-white shadow-[6px_6px_0_0_#C6CFDB]"
        >
          <div className="border-b-2 border-primary-700 px-4 pb-2.5 pt-4 sm:px-6">
            <h2 id="slip-title" className="text-sm font-bold uppercase tracking-[0.08em] text-primary-700">
              Phiếu chênh lệch 2027
            </h2>
            <span key={scenario} className={`absolute -top-3.5 right-2 inline-block sm:right-4 ${touched ? 'animate-scale-in' : ''}`}>
              <span className="stamp bg-white !border-[3px] ![border-style:double] !-rotate-3">{current.label}</span>
            </span>
          </div>

          <div aria-live="polite" aria-atomic="true" className="px-4 pt-3 sm:px-6 sm:pt-5">
            <p className="text-base font-semibold text-primary-700">{verdict}</p>
            {/* Font size follows the width of this box and the number length, so it never overflows */}
            <div className="[container-type:inline-size]">
            <p
              key={total}
              id="wallet-total"
              style={{ fontSize: `min(3.75rem, ${(100 / (totalText.length * 0.62)).toFixed(2)}cqw)` }}
              className={`whitespace-nowrap border-b-4 border-double border-primary-700 pb-1 font-data font-semibold leading-tight tracking-tight ${tone} ${
                touched ? 'animate-[fadeInUp_150ms_ease-out]' : ''
              }`}
            >
              {totalText}
            </p>
            </div>
            {total !== 0 && (
              <ul className="mt-2 space-y-1">
                {phases.map(({ from, to, monthly }) => (
                  <li key={from} className="leader-row text-sm">
                    <span className="leader-label text-primary-500">
                      {phases.length === 1
                        ? 'Mỗi tháng'
                        : to === 12
                          ? `Từ tháng ${from}`
                          : from === to
                            ? `Tháng ${from}`
                            : `Tháng ${from} đến tháng ${to}`}
                    </span>
                    <span aria-hidden="true" className="leader-dots" />
                    <span className="whitespace-nowrap font-data font-semibold text-primary-700">
                      {monthly > 0 ? '+' : ''}
                      {money(monthly)} đ{phases.length > 1 && '/tháng'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="px-4 pt-2 text-xs text-primary-400 sm:px-6">
            Giả định giá trước thuế không đổi, người bán chuyển hết thuế vào giá.
          </p>

          {rows.length > 0 || input.fuelLiters > 0 ? (
            <>
              {/* Tear line with two punched notches */}
              <div aria-hidden="true" className="relative my-4 border-t-2 border-dashed border-primary-200">
                <span className="absolute -left-[10px] -top-[9px] h-4 w-4 rounded-full border-2 border-primary-700 bg-paper [clip-path:inset(0_0_0_50%)]" />
                <span className="absolute -right-[10px] -top-[9px] h-4 w-4 rounded-full border-2 border-primary-700 bg-paper [clip-path:inset(0_50%_0_0)]" />
              </div>

              <div className="px-4 pb-5 sm:px-6">
                {rows.length > 0 && (
                  <CompareBars
                    caption="Số tiền mỗi khoản làm ví bạn đổi trong cả năm 2027"
                    rows={rows}
                    format={dong}
                    legend={
                      split
                        ? [
                            { key: 'sure', label: 'Giống nhau ở cả ba kịch bản' },
                            { key: 'wait', label: 'Tùy nghị quyết: thuế môi trường tháng 1 đến 3' },
                          ]
                        : undefined
                    }
                  />
                )}
                {yearly.fuel !== 0 && (
                  <p className="mt-3 text-xs text-primary-500">
                    {split && (
                      <>
                        <strong className="font-semibold text-primary-700">
                          Trong đó {formatNumber(-pending)} đ tùy nghị quyết.
                        </strong>{' '}
                      </>
                    )}
                    Xăng: {money(months[0].fuel)} đ/tháng đến hết tháng 3, {money(months[3].fuel)} đ/tháng từ tháng 4.
                  </p>
                )}

                {input.fuelLiters > 0 && FUEL_SCENARIOS.length > 1 && (
                  <div className="mt-4 border-t border-line pt-3">
                    <p id="scenario-label" className="mb-2 text-sm font-semibold text-primary-700">
                      Thuế xăng tháng 1 đến 3
                    </p>
                    <div role="radiogroup" aria-labelledby="scenario-label" className="grid grid-cols-3">
                      {FUEL_SCENARIOS.map((s) => (
                        <label key={s.id} className="min-w-0 cursor-pointer">
                          <input
                            type="radio"
                            name="fuel-scenario"
                            value={s.id}
                            checked={scenario === s.id}
                            onChange={() => {
                              setTouched(true);
                              setScenario(s.id);
                            }}
                            className="peer sr-only"
                          />
                          <span
                            className={`flex min-h-[44px] items-center justify-center border border-primary-700 px-1 text-center text-[13px] font-semibold leading-4 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary-600 ${
                              scenario === s.id ? 'bg-primary-700 text-white' : 'bg-white text-primary-600 hover:bg-primary-50'
                            }`}
                          >
                            {SCENARIO_BUTTON[s.id]}
                          </span>
                        </label>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-primary-500">
                      {current.note} Cả ba kịch bản đều tính GTGT 10% với xăng từ 01/01/2027 và như nhau từ 01/4/2027.
                    </p>
                    {scenario === 'law' && (
                      <p className="mt-2 border-l-4 border-seal pl-3 text-xs text-primary-700">
                        Thuế môi trường tháng 1 đến 3 tùy nghị quyết về xăng dầu. Nếu theo phương án 1:{' '}
                        <span className="whitespace-nowrap font-data font-semibold">
                          {money(computeWallet({ ...input, scenario: 'pa1' }).yearlyTotal)} đ/năm
                        </span>
                        . Theo phương án 2:{' '}
                        <span className="whitespace-nowrap font-data font-semibold">
                          {money(computeWallet({ ...input, scenario: 'pa2' }).yearlyTotal)} đ/năm
                        </span>
                        .
                      </p>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="h-4" />
          )}
        </section>
      </div>

      {/* ===== Extra inputs ===== */}
      <div className="mt-3 min-w-0 lg:col-span-5 lg:mt-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span id="dependents-label" className="text-sm font-medium text-primary-500">
            Người phụ thuộc
          </span>
          <div role="group" aria-labelledby="dependents-label" className="flex items-center rounded-md border border-primary-200 bg-white">
            {([-1, 1] as const).map((step) => (
              <button
                key={step}
                type="button"
                aria-label={step < 0 ? 'Giảm số người phụ thuộc' : 'Tăng số người phụ thuộc'}
                onClick={() => set('dependents', String(Math.max(0, input.dependents + step)))}
                className={`h-11 w-11 text-xl text-primary-600 hover:bg-primary-50 ${step > 0 ? 'order-3' : 'order-1'}`}
              >
                {step < 0 ? '−' : '+'}
              </button>
            ))}
            <output className="order-2 w-10 text-center font-data font-semibold text-primary-700">{input.dependents}</output>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 items-end gap-3">
          <div className="min-w-0">
            <label htmlFor="wallet-fuel-item" className={LABEL}>
              Loại xăng
            </label>
            <select
              id="wallet-fuel-item"
              value={fuelItem}
              onChange={(e) => {
                const next = e.target.value as WalletInput['fuelItem'];
                // Follow the published price only while the user has not typed their own
                if (input.fuelPrice === FUEL_DEFAULT_PRICE[fuelItem]) set('fuelPrice', String(FUEL_DEFAULT_PRICE[next]));
                setFuelItem(next);
              }}
              className={`${INPUT} text-base`}
            >
              <option value="e10">E10 RON95</option>
              <option value="e5">E5 RON92</option>
            </select>
          </div>
          {field('fuelPrice', 'Giá xăng cuối 2026 (đ/lít)')}
        </div>
        <p className="mt-1.5 text-xs text-primary-400">
          Kỳ điều hành 24/12/2026: E10 RON95-III {formatNumber(FUEL_DEFAULT_PRICE.e10)} đ/lít, E5 RON92{' '}
          {formatNumber(FUEL_DEFAULT_PRICE.e5)} đ/lít. Nhập giá trước 01/01/2027: giá sau ngày này đã có thuế mới, nhập vào sẽ
          bị tính hai lần.
        </p>
        <p className="mt-2 text-xs text-primary-400">
          Chi tiêu chịu GTGT 8%: lấy mức chi cuối năm 2026, ví dụ ăn ngoài hàng, quần áo, giày dép, đồ dùng gia đình. Không tính: cước viễn thông,
          ngân hàng, bảo hiểm, nhà đất, hàng chịu thuế tiêu thụ đặc biệt (bia, rượu, thuốc lá, nước ngọt có đường), xăng.
        </p>
        {input.gross > 0 && input.gross < MIN_WAGE_2027 && (
          <p className="mt-2 border-l-4 border-seal pl-3 text-sm text-primary-700">
            Làm đủ giờ ở vùng I thì lương từ 01/01/2027 không được thấp hơn {formatNumber(MIN_WAGE_2027)} đ/tháng. Vùng khác có mức
            thấp hơn.
          </p>
        )}

        <div className="mt-4 divide-y divide-line border-y border-line">
          <details>
            <summary className={SUMMARY}>Thêm bia, nước ngọt, thuốc lá</summary>
            <div className="space-y-3 pb-4">
              <div className="grid grid-cols-2 items-end gap-3">
                {field('beerCans', 'Bia (lon/tháng)')}
                {field('beerPrice', 'Giá một lon cuối 2026 (đ)')}
              </div>
              <div className="grid grid-cols-2 items-end gap-3">
                {field('softDrinks', 'Nước ngọt (chai/tháng)')}
                {field('softDrinkPrice', 'Giá một chai cuối 2026 (đ)')}
              </div>
              <div className="grid grid-cols-2 items-end gap-3">
                {field('cigarettePacks', 'Thuốc lá (bao/tháng)')}
                {field('cigarettePrice', 'Giá một bao cuối 2026 (đ)')}
              </div>
            </div>
          </details>
          <details>
            <summary className={SUMMARY}>Cách tính và giả định</summary>
            <ul className="list-disc space-y-1.5 pb-4 pl-5 text-sm text-primary-500">
              <li>So cả năm 2027 với cùng mức chi tiêu tính theo thuế, phí của ngày 31/12/2026.</li>
              <li>Giá chưa thuế giữ nguyên; người bán chuyển trọn phần thuế tăng vào giá bán.</li>
              <li>
                Giá xăng do Nhà nước điều hành theo giá thế giới. Đây chỉ là phần thuế thay đổi, không phải dự báo giá xăng.
                Giá mặc định là giá E10 RON95-III kỳ điều hành 24/12/2026.
              </li>
              <li>
                Xăng: từ 01/01/2027 chịu GTGT 10% và thuế bảo vệ môi trường; từ 01/4/2027 thuế tiêu thụ đặc biệt trở lại (E10
                7%, E5 8%).
              </li>
              <li>
                Lương: vùng I, đóng đủ bảo hiểm trên toàn bộ lương, lương gộp không đổi. Lương dưới 106,2 triệu đồng thì thực
                nhận không đổi.
              </li>
              <li>
                Chưa tính các dự thảo khác (ví dụ BHYT dự kiến tăng từ 01/7/2027). Chưa tính thuế nhập khẩu xăng dầu: mức ưu
                đãi 0% cũng hết 31/12/2026, mức sau đó chưa xác minh được.
              </li>
              <li>Số liệu luật đối chiếu đến {formatViDate(LAW_VERIFIED)}.</li>
            </ul>
          </details>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href={toolPath('calculator')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-primary-600 px-5 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Tính chi tiết thuế lương
          </Link>
          <Link
            href={toolPath('tax-changes')}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-primary-200 bg-white px-5 text-sm font-semibold text-primary-700 hover:border-primary-400"
          >
            Xem mọi thay đổi 2027
          </Link>
        </div>
      </div>
    </div>
  );
}
