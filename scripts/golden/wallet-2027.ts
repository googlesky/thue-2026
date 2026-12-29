// "Your wallet in 2027" (spec 3.4). Baseline: rules of 31/12/2026; after: each month of 2027. All dates pinned.
import assert from 'node:assert/strict';
import {
  WALLET_BASELINE,
  WALLET_DEFAULTS,
  FUEL_DEFAULT_PRICE,
  HIGHLIGHTS_2027,
  SAME_ITEM_EXTRAS_2027,
  computeWallet,
  type WalletInput,
  type WalletSource,
} from '@/lib/wallet2027';
import { basePriceFromRetail, calculateExcise } from '@/lib/exciseTaxCalculator';

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const run = (input: Partial<WalletInput> = {}) => computeWallet({ ...WALLET_DEFAULTS, ...input });
const SOURCES: WalletSource[] = ['fuel', 'vat', 'beer', 'softDrink', 'cigarette', 'salary'];
const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
// Every source at zero, so one source can be measured alone
const none: Partial<WalletInput> = { gross: 0, fuelLiters: 0, vatSpending: 0 };

eq(WALLET_BASELINE, new Date(2026, 11, 31), 'baseline date');
eq(FUEL_DEFAULT_PRICE, { e10: 18_631, e5: 17_903 }, 'default pump prices');
eq([WALLET_DEFAULTS.gross, WALLET_DEFAULTS.fuelItem, WALLET_DEFAULTS.fuelPrice, WALLET_DEFAULTS.scenario], [30_000_000, 'e10', 18_631, 'law'], 'defaults');

// Default inputs. Fuel Jan-Mar 87,347 x 3 + Apr-Dec 108,866 x 9 = 262,041 + 979,794 = 1,241,835.
// VAT: 5,000,000 / 1.08 x 0.02 = 92,592.59 -> 92,593 x 12 = 1,111,116. Total 2,352,951.
const law = run();
eq(law.yearly, { fuel: -1_241_835, vat: -1_111_116, beer: 0, softDrink: 0, cigarette: 0, salary: 0 }, 'yearly by source');
// Pending: (87,347 - 27,947) x 3 = 178,200
eq([law.yearlyTotal, law.fuelPendingYearly], [-2_352_951, -178_200], 'default totals');
// 87,347 + 92,593 = 179,940; 108,866 + 92,593 = 201,459
eq(law.phases, [{ from: 1, to: 3, monthly: -179_940 }, { from: 4, to: 12, monthly: -201_459 }], 'default phases');

// pa1: 27,947 x 3 + 979,794 + 1,111,116 = 2,174,751; month 27,947 + 92,593 = 120,540
const pa1 = run({ scenario: 'pa1' });
eq([pa1.yearlyTotal, pa1.phases[0].monthly, pa1.fuelPendingYearly], [-2_174_751, -120_540, 0], 'pa1');
// pa2: 42,797 x 3 + 979,794 + 1,111,116 = 2,219,301; month 135,390; pending (42,797 - 27,947) x 3 = 44,550
const pa2 = run({ scenario: 'pa2' });
eq([pa2.yearlyTotal, pa2.phases[0].monthly, pa2.fuelPendingYearly], [-2_219_301, -135_390, -44_550], 'pa2');

// Fuel table, 15 litres a month. E10: base 15 x 18,631 = 279,465.
//   Jan law: env 15 x 3,600 = 54,000; VAT 33,346.5 -> 33,347; +87,347. Apr: excise 7% = 19,563; VAT 35,303; +108,866.
// E5: base 15 x 17,903 = 268,545.
//   Jan law: env 15 x 3,800 = 57,000; VAT 32,555; +89,555. Apr: excise 8% = 21,484; VAT 34,703; +113,187.
for (const [fuelItem, scenario, q1, rest, year, pending] of [
  ['e10', 'law', -87_347, -108_866, -1_241_835, -178_200],
  ['e10', 'pa1', -27_947, -108_866, -1_063_635, 0],
  ['e10', 'pa2', -42_797, -108_866, -1_108_185, -44_550],
  ['e5', 'law', -89_555, -113_187, -1_287_348, -188_100],
  ['e5', 'pa1', -26_855, -113_187, -1_099_248, 0],
  ['e5', 'pa2', -42_530, -113_187, -1_146_273, -47_025],
] as const) {
  const r = run({ fuelItem, fuelPrice: FUEL_DEFAULT_PRICE[fuelItem], scenario });
  eq(
    [r.months[0].fuel, r.months[2].fuel, r.months[3].fuel, r.months[11].fuel, r.yearly.fuel, r.fuelPendingYearly],
    [q1, q1, rest, rest, year, pending],
    `${fuelItem} ${scenario}`,
  );
}

// Salary: only the higher unemployment insurance cap (106.2m -> 114m), 1% employee share, net of marginal PIT.
// 110m: 3.8m x 1% = 38,000 x 0.7 = 26,600. 120m: 78,000 x 0.7 = 54,600. 200m: 78,000 x 0.65 = 50,700.
for (const dependents of [0, 2]) {
  for (const [gross, monthly] of [[30_000_000, 0], [110_000_000, -26_600], [120_000_000, -54_600], [200_000_000, -50_700]]) {
    eq(run({ gross, dependents }).months.map((m) => m.salary), Array(12).fill(monthly), `salary ${gross}/${dependents}`);
  }
}

// Beer 24 x 15,000: base price 8,264/can; total 359,979 -> 370,888 = 10,909
eq(run({ ...none, beerCans: 24 }).months.map((m) => m.beer), Array(12).fill(-10_909), 'beer');
eq(run({ ...none, beerCans: 1 }).months[0].beer, -454, 'one can');
// Soft drink 30 x 10,000: base 272,730; 300,003 -> 324,003 = 24,000
eq(run({ ...none, softDrinks: 30 }).months.map((m) => m.softDrink), Array(12).fill(-24_000), 'soft drink');
// Cigarettes 30 x 25,000: 30 x 2,000 x 1.1 = 66,000
eq(run({ ...none, cigarettePacks: 30 }).months.map((m) => m.cigarette), Array(12).fill(-66_000), 'cigarettes');

// Invariants
const all = run({ gross: 150_000_000, beerCans: 24, softDrinks: 30, cigarettePacks: 30 });
const monthTotals = all.months.map((m) => sum(SOURCES.map((s) => m[s])));
eq(all.months.length, 12, '12 months');
eq(all.yearlyTotal, sum(monthTotals), 'yearly total = 12 months');
eq(all.yearlyTotal, sum(SOURCES.map((s) => all.yearly[s])), 'yearly total = sources');
for (const s of SOURCES) eq(all.yearly[s], sum(all.months.map((m) => m[s])), `yearly ${s}`);
for (const p of all.phases) {
  for (let m = p.from; m <= p.to; m++) eq(monthTotals[m - 1], p.monthly, `phase month ${m}`);
}

const zero = run({ ...none, dependents: 0 });
const zeros = { fuel: 0, vat: 0, beer: 0, softDrink: 0, cigarette: 0, salary: 0 };
eq([zero.yearly, zero.yearlyTotal, zero.fuelPendingYearly], [zeros, 0, 0], 'all zero'); // strict: also rejects -0
eq(zero.phases, [{ from: 1, to: 12, monthly: 0 }], 'all zero phases');

// Bad input: non-finite or negative is 0, above the limit is clamped
const bad = run({ gross: NaN, dependents: -3, fuelLiters: Infinity, vatSpending: -1, beerCans: NaN, softDrinks: -5, cigarettePacks: NaN });
eq([bad.yearly, bad.yearlyTotal], [zeros, 0], 'bad input');
const huge = {
  gross: 1e15, dependents: 99, fuelLiters: 1e9, fuelPrice: 1e9, vatSpending: 1e15,
  beerCans: 1e9, beerPrice: 1e12, softDrinks: 1e9, softDrinkPrice: 1e12, cigarettePacks: 1e9, cigarettePrice: 1e12,
};
const limits = {
  gross: 10_000_000_000, dependents: 10, fuelLiters: 2_000, fuelPrice: 100_000, vatSpending: 1_000_000_000,
  beerCans: 3_000, beerPrice: 10_000_000, softDrinks: 3_000, softDrinkPrice: 10_000_000, cigarettePacks: 3_000, cigarettePrice: 10_000_000,
};
eq(run(huge), run(limits), 'clamped to limits');

// Wallet fuel = engine difference, month by month
for (const fuelPrice of [18_631, 17_903, 21_357, 19_999]) {
  for (const fuelLiters of [1, 7, 15, 43.5]) {
    for (const fuelItem of ['e10', 'e5'] as const) {
      const unitPrice = basePriceFromRetail({ itemId: fuelItem, retailPrice: fuelPrice, date: WALLET_BASELINE });
      const total = (date: Date) => calculateExcise({ itemId: fuelItem, unitPrice, quantity: fuelLiters, date }).total;
      eq(
        run({ fuelItem, fuelPrice, fuelLiters }).months.map((m) => m.fuel),
        Array.from({ length: 12 }, (_, m) => total(WALLET_BASELINE) - total(new Date(2027, m, 15))),
        `engine ${fuelItem} ${fuelPrice} x ${fuelLiters}`,
      );
    }
  }
}

eq(HIGHLIGHTS_2027.map((h) => [h.key, h.before, h.after, h.unit, h.pending ?? false]), [
  ['vat', 8, 10, '%', false],
  ['fuel-vat', 0, 10, '%', false],
  ['fuel-ept', 0, 4_000, 'đ/lít', true],
  ['beer', 65, 70, '%', false],
  ['soft-drink', 0, 8, '%', false],
  ['cigarette', 0, 2_000, 'đ/bao', false],
  ['min-wage', 5_310_000, 5_700_000, 'đ/tháng', false],
  ['bhtn-cap', 106_200_000, 114_000_000, 'đ/tháng', false],
], 'highlights');
for (const h of HIGHLIGHTS_2027) eq([!!h.label, !!h.affects, !!h.tab], [true, true, true], `highlight ${h.key} complete`);

// "Same item, from 01/01/2027": 1,000,000 x 2/108 = 18,519; can 454; bottle 10,800 - 10,000 = 800; pack 2,000 x 1.1 = 2,200
eq(SAME_ITEM_EXTRAS_2027.map((i) => [i.key, i.price, i.extra]), [
  ['vat-bill', 1_000_000, 18_519],
  ['beer', 15_000, 454],
  ['soft-drink', 10_000, 800],
  ['cigarette', 25_000, 2_200],
], 'same item extras');

console.log(`wallet-2027: ${n} ca đạt`);
