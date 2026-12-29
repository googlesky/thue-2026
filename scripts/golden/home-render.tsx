// Home page "your wallet in 2027": server render of the pay slip and of the whole page.
import assert from 'node:assert/strict';
import React from 'react';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import HomePage from '@/app/page';
import Wallet2027 from '@/components/Wallet2027';
import { TAB_GROUPS } from '@/lib/tabCatalog';
import { toolPath } from '@/lib/toolPages';
import type { WalletInput } from '@/lib/wallet2027';

const slip = (initial?: Partial<WalletInput>) => renderToStaticMarkup(<Wallet2027 initial={initial} />);
const has = (s: string, ...parts: string[]) => parts.forEach((p) => assert.ok(s.includes(p), `missing: ${p}`));
const lacks = (s: string, ...parts: string[]) => parts.forEach((p) => assert.ok(!s.includes(p), `unexpected: ${p}`));
const STRIPES = 'repeating-linear-gradient';

// Default answer. The same literals at every fake clock = the slip does not depend on today
const base = slip();
has(base, '>2.352.951 đ<', '−179.940', '−201.459', '−1.241.835', '−1.111.116', '178.200', 'Theo luật đã ban hành', 'Tùy nghị quyết', STRIPES);
has(base, 'Giống nhau ở cả ba kịch bản', 'Cả năm 2027, ví bạn hụt', 'đ tùy nghị quyết', '−2.174.751', '−2.219.301', 'aria-live="polite"');
has(base, '−179.940 đ/tháng', '−201.459 đ/tháng', 'người bán chuyển hết thuế vào giá');
assert.equal((base.match(/type="radio"/g) ?? []).length, 3, 'three fuel scenarios');
// No line of the slip may change with the clock: only the status line under the H1 does, and it is empty before mount
assert.equal(base, slip({}), 'stable render');
// The slip outlives the pending resolution without a redeploy, so it must not say it is still awaited
lacks(base.toLowerCase(), 'chờ nghị quyết');

// Draft scenarios
const pa1 = slip({ scenario: 'pa1' });
has(pa1, '>2.174.751 đ<', 'Dự thảo, phương án 1');
lacks(pa1, 'tùy nghị quyết', STRIPES, 'Giống nhau ở cả ba kịch bản');
has(slip({ scenario: 'pa2' }), '>2.219.301 đ<', '44.550', 'đ tùy nghị quyết', 'Dự thảo, phương án 2', STRIPES);

// Salary above the unemployment insurance cap
has(slip({ gross: 120_000_000 }), 'Lương thực nhận', '−655.200');

// No fuel: no fuel row, no scenario picker
const noFuel = slip({ fuelLiters: 0 });
lacks(noFuel, 'type="radio"', STRIPES, '−1.241.835');
has(noFuel, '−1.111.116', 'Mỗi tháng', '−92.593');

// Nothing bought, salary untouched
has(slip({ fuelLiters: 0, vatSpending: 0, gross: 0 }), 'không làm ví bạn đổi');
// Below the new regional minimum wage
has(slip({ gross: 5_000_000 }), '5.700.000');
lacks(base, 'Làm đủ giờ ở vùng I');
// Prices typed in are read as end-of-2026 prices, tax included, so the fields must say so
has(base, 'Giá xăng cuối 2026', 'Nhập giá trước 01/01/2027');
// Verdict wording and sign must not negate each other
lacks(base, '>−2.352.951');

// Whole page
// Header reads the current path
const page = renderToStaticMarkup(
  <PathnameContext.Provider value="/">
    <HomePage />
  </PathnameContext.Provider>,
);
const hrefs = new Set([...page.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/\/$/, '')));
const tools = TAB_GROUPS.flatMap((g) => g.tabs.map((t) => toolPath(t.id).replace(/\/$/, '')));
assert.equal(new Set(tools).size, 51);
assert.deepEqual(tools.filter((t) => !hrefs.has(t)), [], 'all 51 tool links are in the HTML');
assert.ok(![...hrefs].some((h) => h.includes('/tinh-thue#')), 'no hash links left');
assert.equal((page.match(/data-role=/g) ?? []).length, 4, 'four role entries');
assert.equal((page.match(/data-highlight=/g) ?? []).length, 6, 'six before/after figures');
assert.equal((page.match(/data-faq=/g) ?? []).length, 4, 'four questions');
const vatFuel = page.match(/data-highlight="fuel-vat"[\s\S]*?<\/figure>/)?.[0] ?? '';
has(vatFuel, 'không thu', '10%');
lacks(vatFuel, '>0%');
has(page, 'id="thay-doi"', 'id="cong-cu"', '"FAQPage"');
lacks(page, 'Mốc mới');
const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
assert.equal(ld.mainEntity.length, 4);
for (const item of ld.mainEntity) {
  has(page, item.name);
  assert.ok(item.acceptedAnswer.text.split(/\s+/).length <= 60, `answer too long: ${item.name}`);
}

console.log('home-render OK');
