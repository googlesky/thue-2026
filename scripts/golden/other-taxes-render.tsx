// Smoke render sáu tab "Thuế khác" (SSR): số mặc định đúng, không emoji, ô nhập nào cũng có nhãn, cột so sánh không trùng.
// Đạt ở cả ba đồng hồ: thật (2026), GOLDEN_NOW=2027-02-15T09:00 và 2028-01-10T09:00.
import assert from 'node:assert/strict';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { CorporateTax } from '@/components/OtherTaxes/CorporateTax';
import { ExciseTax } from '@/components/OtherTaxes/ExciseTax';
import { RegistrationFee } from '@/components/OtherTaxes/RegistrationFee';
import { LandTax } from '@/components/OtherTaxes/LandTax';
import { ImportTax } from '@/components/OtherTaxes/ImportTax';
import { EnvironmentTax } from '@/components/OtherTaxes/EnvironmentTax';
import { TAB_GROUPS } from '@/lib/tabCatalog';
import { basePriceFromRetail, calculateExcise } from '@/lib/exciseTaxCalculator';

const year = new Date().getFullYear();
const render = (C: () => React.JSX.Element) => {
  const html = renderToString(<C />).replace(/<!-- -->/g, '');
  const name = C.name;
  assert.ok(!/\p{Extended_Pictographic}/u.test(html), `${name}: không emoji`);
  for (const [, tag, attrs] of html.matchAll(/<(input|select)\b([^>]*)>/g)) {
    if (attrs.includes('type="checkbox"')) continue; // nằm trong <label>
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    assert.ok(id && html.includes(`for="${id}"`), `${name}: ${tag} thiếu nhãn`);
  }
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, (html.match(/<label[^>]*><input type="checkbox"/g) ?? []).length, `${name}: checkbox trong label`);
  for (const [, head] of html.matchAll(/<thead>(.*?)<\/thead>/g)) {
    const columns = [...head.matchAll(/<th[^>]*>(.*?)<\/th>/g)].map((m) => m[1]);
    assert.equal(new Set(columns).size, columns.length, `${name}: cột trùng ${columns}`);
  }
  return html;
};
const has = (html: string, ...texts: string[]) => {
  for (const t of texts) assert.ok(html.includes(t), `thiếu "${t}"`);
};

// TNDN: 5 tỷ doanh thu, 4 tỷ chi phí, dịch vụ.
// 2026: 1 tỷ × 17% = 170tr, giảm 30% còn 119tr. 2027: 5 tỷ × 1,5% = 75tr, giảm còn 52,5tr. 2028: 75tr.
const corporate = render(CorporateTax);
has(corporate, '170.000.000', '119.000.000', '52.500.000', '75.000.000', 'Kỳ 2026', 'Kỳ 2027', 'Kỳ 2028');
const headline = year <= 2026 ? '119.000.000' : year === 2027 ? '52.500.000' : '75.000.000';
assert.match(corporate, new RegExp(`text-3xl[^>]*>${headline.replace(/\./g, '\\.')} đ`), 'TNDN: số chính');

// TTĐB bia 15.000 đ/lon: hôm nay (2026) 8.264 × 65% = 5.372; 2027: 8.021 × 70% = 5.615
const excise = render(ExciseTax);
const base = basePriceFromRetail({ itemId: 'beer', retailPrice: 15_000, date: new Date() });
assert.equal(calculateExcise({ itemId: 'beer', unitPrice: base, quantity: 1, date: new Date() }).total, 15_000, 'giá bia khứ hồi');
has(excise, year <= 2026 ? '5.372 đ' : year === 2027 ? '5.615 đ' : '5.844 đ', '15.000 đ', '>2031<', '<optgroup label="Rượu, bia">');

// Trước bạ: ô tô 800tr × 10% = 80tr
const registration = render(RegistrationFee);
has(registration, '80.000.000 đ', 'Hôm nay', '01/01/2031');
assert.equal(registration.includes('01/01/2027'), year < 2027);

// Đất ở 200 m², hạn mức 150, 30tr/m²: 150 × 30tr × 0,03% = 1.350.000; 50 × 30tr × 0,07% = 1.050.000; tổng 2.400.000
const land = render(LandTax);
has(land, '1.350.000 đ', '1.050.000 đ', '2.400.000 đ');
assert.equal(land.includes('Năm 2028'), year < 2028, 'đất: so sánh 2027/2028');

// Nhập khẩu 1,5tr, thuế NK 5% (75.000 ≤ 100.000 nên miễn đến 28/02/2027), mua qua sàn.
// 2026: GTGT 8% = 120.000; 2027: 150.000; từ 01/3/2027: 75.000 + 10% × 1.575.000 = 232.500
const imports = render(ImportTax);
const newParcelRule = new Date() >= new Date(2027, 2, 1);
has(imports, year <= 2026 ? '120.000 đ' : newParcelRule ? '232.500 đ' : '150.000 đ', 'Dự thảo');
if (!newParcelRule) has(imports, '232.500', '01/03/2027');
else assert.ok(!imports.includes('Theo từng mốc'), 'nhập khẩu: hết mốc thì ẩn bảng');

// BVMT xăng E10 40 lít: 2026 = 0; 2027: 40 × 4.000 × 90% = 144.000
const environment = render(EnvironmentTax);
has(environment, '3.600', year <= 2026 ? '144.000' : '144.000 đ');
assert.equal(environment.includes('Chênh lệch'), year <= 2026);
// The draft only covers up to 31/3/2027, so its note disappears afterwards
assert.equal(environment.includes('Dự thảo'), new Date() < new Date(2027, 3, 1), 'draft note visibility');

// Nhóm "Thuế khác" đứng sau "Tính toán", GTGT chuyển sang đó
assert.equal(TAB_GROUPS[1].label, 'Thuế khác');
assert.deepEqual(TAB_GROUPS[1].tabs.map((t) => t.id), ['vat', 'corporate-tax', 'excise-tax', 'registration-fee', 'land-tax', 'import-tax', 'environment-tax']);
assert.ok(!TAB_GROUPS[0].tabs.some((t) => t.id === 'vat'));

console.log(`other-taxes-render: đạt (năm ${year})`);
