/**
 * "Your wallet in 2027": what the 2027 tax changes do to one person's monthly money.
 * Baseline is pinned to the rules of 31/12/2026, "after" is each month of 2027, so the result
 * never depends on today's date. Sign convention: negative = less money left, positive = more.
 */

import { FUEL_SCENARIOS, getEnvironmentTaxRate, type FuelScenarioId } from '@/lib/environmentTaxCalculator';
import { basePriceFromRetail, calculateExcise, getExciseRate } from '@/lib/exciseTaxCalculator';
import {
  calculateNewTax,
  getMaxUnemploymentInsuranceSalary,
  getRegionalMinimumWages,
} from '@/lib/taxCalculator';
import { isVATReductionPeriod, VAT_RATES } from '@/lib/vatCalculator';
import type { TabType } from '@/lib/tabCatalog';

export const WALLET_BASELINE = new Date(2026, 11, 31);
// Every change in 2027 lands on the 1st of a month, so the 15th stands for the whole month (m = 0..11)
const monthDate = (m: number) => new Date(2027, m, 15);

// E10 RON95-III and E5 RON92, price period of 24/12/2026
export const FUEL_DEFAULT_PRICE = { e10: 18_631, e5: 17_903 } as const;

export interface WalletInput {
  gross: number; // monthly gross salary
  dependents: number;
  fuelLiters: number; // per month
  fuelItem: 'e10' | 'e5';
  fuelPrice: number; // VND per litre, taxes of 31/12/2026 included
  vatSpending: number; // monthly spending on 8% VAT goods, tax included
  beerCans: number;
  beerPrice: number;
  softDrinks: number;
  softDrinkPrice: number;
  cigarettePacks: number;
  cigarettePrice: number;
  scenario: FuelScenarioId;
}

export const WALLET_DEFAULTS: WalletInput = {
  gross: 30_000_000,
  dependents: 0,
  fuelLiters: 15,
  fuelItem: 'e10',
  fuelPrice: FUEL_DEFAULT_PRICE.e10,
  vatSpending: 5_000_000,
  beerCans: 0,
  beerPrice: 15_000,
  softDrinks: 0,
  softDrinkPrice: 10_000,
  cigarettePacks: 0,
  cigarettePrice: 25_000,
  scenario: 'law',
};

export type WalletSource = 'fuel' | 'vat' | 'beer' | 'softDrink' | 'cigarette' | 'salary';

export interface WalletResult {
  months: Record<WalletSource, number>[]; // 12 entries
  yearly: Record<WalletSource, number>;
  yearlyTotal: number;
  fuelPendingYearly: number; // <= 0, part of yearly.fuel still waiting for a resolution
  phases: { from: number; to: number; monthly: number }[]; // runs of months with the same total, 1-based
}

const clamp = (v: number, max: number) => (Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0);

/** Extra money paid on date x compared with the baseline, pre-tax price unchanged */
function exciseDelta(itemId: string, retail: number, quantity: number, x: Date, fuelScenario: FuelScenarioId = 'law') {
  const unitPrice = basePriceFromRetail({ itemId, retailPrice: retail, date: WALLET_BASELINE });
  const after = calculateExcise({ itemId, unitPrice, quantity, date: x, fuelScenario }).total;
  return after - calculateExcise({ itemId, unitPrice, quantity, date: WALLET_BASELINE }).total;
}

const vatRate = (x: Date) => (isVATReductionPeriod(x) ? VAT_RATES.reduced : VAT_RATES.standard);
// Seller passes the whole VAT increase on
const vatExtra = (spending: number, x: Date) =>
  Math.round((spending / (1 + vatRate(WALLET_BASELINE))) * (vatRate(x) - vatRate(WALLET_BASELINE)));

export function computeWallet(input: WalletInput): WalletResult {
  const gross = clamp(input.gross, 10_000_000_000);
  const dependents = Math.floor(clamp(input.dependents, 10));
  const fuelLiters = clamp(input.fuelLiters, 2_000);
  const fuelPrice = clamp(input.fuelPrice, 100_000);
  const vatSpending = clamp(input.vatSpending, 1_000_000_000);
  const beerCans = clamp(input.beerCans, 3_000);
  const beerPrice = clamp(input.beerPrice, 10_000_000);
  const softDrinks = clamp(input.softDrinks, 3_000);
  const softDrinkPrice = clamp(input.softDrinkPrice, 10_000_000);
  const cigarettePacks = clamp(input.cigarettePacks, 3_000);
  const cigarettePrice = clamp(input.cigarettePrice, 10_000_000);

  const net = (x: Date) =>
    calculateNewTax({ grossIncome: gross, dependents, region: 1, calculationDate: x }).netIncome;
  const netBefore = net(WALLET_BASELINE);

  let fuelPendingYearly = 0;
  // "0 - x" instead of "-x" keeps zero from becoming -0
  const months = Array.from({ length: 12 }, (_, m): Record<WalletSource, number> => {
    const d = monthDate(m);
    const fuelUnder = (s: FuelScenarioId) => 0 - exciseDelta(input.fuelItem, fuelPrice, fuelLiters, d, s);
    const fuel = fuelUnder(input.scenario);
    // Certain part = the smallest loss across all scenarios; the rest waits for the resolution
    fuelPendingYearly += fuel - Math.max(...FUEL_SCENARIOS.map((s) => fuelUnder(s.id)));
    return {
      fuel,
      vat: 0 - vatExtra(vatSpending, d),
      beer: 0 - exciseDelta('beer', beerPrice, beerCans, d),
      softDrink: 0 - exciseDelta('soft-drink', softDrinkPrice, softDrinks, d),
      cigarette: 0 - exciseDelta('cigarette', cigarettePrice, cigarettePacks, d),
      salary: Math.round(net(d) - netBefore),
    };
  });

  const yearly: Record<WalletSource, number> = { fuel: 0, vat: 0, beer: 0, softDrink: 0, cigarette: 0, salary: 0 };
  const phases: WalletResult['phases'] = [];
  months.forEach((month, i) => {
    let monthly = 0;
    for (const source of Object.keys(yearly) as WalletSource[]) {
      yearly[source] += month[source];
      monthly += month[source];
    }
    const last = phases[phases.length - 1];
    if (last && last.monthly === monthly) last.to = i + 1;
    else phases.push({ from: i + 1, to: i + 1, monthly });
  });
  const yearlyTotal = Object.values(yearly).reduce((sum, v) => sum + v, 0);

  return { months, yearly, yearlyTotal, fuelPendingYearly, phases };
}

// ===== Before / after pairs =====

export interface Highlight {
  key: string;
  label: string;
  unit: string;
  before: number;
  after: number;
  affects: string;
  tab: TabType;
  pending?: boolean;
}

const AFTER = monthDate(0);
const pair = (read: (x: Date) => number) => ({ before: read(WALLET_BASELINE), after: read(AFTER) });
const percent = (rate: number) => Math.round(rate * 1000) / 10;

export const HIGHLIGHTS_2027: Highlight[] = [
  { key: 'vat', label: 'GTGT hàng thuộc diện giảm', unit: '%', ...pair((x) => percent(vatRate(x))), affects: 'Người mua hàng, dịch vụ đang chịu GTGT 8%', tab: 'vat' },
  { key: 'fuel-vat', label: 'GTGT với xăng', unit: '%', ...pair((x) => percent(calculateExcise({ itemId: 'e10', unitPrice: 0, quantity: 0, date: x }).vatRate)), affects: 'Người đổ xăng', tab: 'excise-tax' },
  { key: 'fuel-ept', label: 'Thuế môi trường với xăng', unit: 'đ/lít', ...pair((x) => getEnvironmentTaxRate('petrol', x)), affects: 'Người đổ xăng', tab: 'environment-tax', pending: true },
  { key: 'beer', label: 'Tiêu thụ đặc biệt bia', unit: '%', ...pair((x) => percent(getExciseRate('beer', x).rate)), affects: 'Người uống bia', tab: 'excise-tax' },
  { key: 'soft-drink', label: 'Tiêu thụ đặc biệt nước ngọt', unit: '%', ...pair((x) => percent(getExciseRate('soft-drink', x).rate)), affects: 'Người mua nước ngọt có đường', tab: 'excise-tax' },
  { key: 'cigarette', label: 'Thu thêm mỗi bao thuốc lá', unit: 'đ/bao', ...pair((x) => getExciseRate('cigarette', x).absolute), affects: 'Người hút thuốc lá', tab: 'excise-tax' },
  { key: 'min-wage', label: 'Lương tối thiểu vùng I', unit: 'đ/tháng', ...pair((x) => getRegionalMinimumWages(x)[1].wage), affects: 'Người hưởng lương tối thiểu vùng', tab: 'insurance' },
  { key: 'bhtn-cap', label: 'Trần đóng BHTN vùng I', unit: 'đ/tháng', ...pair((x) => getMaxUnemploymentInsuranceSalary(x)[1]), affects: 'Lương trên 106,2 triệu đồng mỗi tháng', tab: 'insurance' },
];

// "Same item, from 01/01/2027 you pay this much more"
const sameItem = (key: string, label: string, itemId: string, price: number) => ({
  key,
  label,
  price,
  extra: exciseDelta(itemId, price, 1, AFTER),
});

export const SAME_ITEM_EXTRAS_2027: { key: string; label: string; price: number; extra: number }[] = [
  { key: 'vat-bill', label: 'Hóa đơn hàng chịu GTGT 8%', price: 1_000_000, extra: vatExtra(1_000_000, AFTER) },
  sameItem('beer', 'Một lon bia', 'beer', WALLET_DEFAULTS.beerPrice),
  sameItem('soft-drink', 'Một chai nước ngọt', 'soft-drink', WALLET_DEFAULTS.softDrinkPrice),
  sameItem('cigarette', 'Một bao thuốc lá', 'cigarette', WALLET_DEFAULTS.cigarettePrice),
];
