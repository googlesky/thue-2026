// Sổ thay đổi luật: cấu trúc
import assert from 'node:assert/strict';
import { LAW_CHANGES, LAW_DRAFTS, LAW_CHANGE_TAX_LABELS, isEffective, lawStatus, parseLocalDate, formatViDate } from '@/lib/lawChanges';
import { TAB_GROUPS } from '@/lib/tabCatalog';
import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToString } from 'react-dom/server';
import LawInfoModal from '@/components/ui/LawInfoModal';
import TaxLawHistory from '@/components/TaxLawHistory/TaxLawHistory';
import ScenarioColumn from '@/components/YearlyComparison/ScenarioColumn';
import { toolHref } from '@/lib/toolPages';
import TaxChangesOverview from '@/components/TaxChangesOverview/TaxChangesOverview';
import { getRegionalMinimumWages, getMaxUnemploymentInsuranceSalary, getEmployerInsuranceRates, getMaxSocialInsuranceSalary } from '@/lib/taxCalculator';
import { getExciseRate } from '@/lib/exciseTaxCalculator';
import { getEnvironmentTaxRate } from '@/lib/environmentTaxCalculator';
import { getPercentageMethodMaxRevenue, BUSINESS_PIT_REDUCTION } from '@/lib/householdBusinessTaxCalculator';
import { PERCENTAGE_METHOD_LIMIT_2027, CORPORATE_REDUCTION } from '@/lib/corporateTaxCalculator';

let n = 0;
const ok = (c: unknown, msg: string) => { assert.ok(c, msg); n++; };
const tabs = new Set(TAB_GROUPS.flatMap((g) => g.tabs.map((t) => t.id)));

for (let i = 1; i < LAW_CHANGES.length; i++) ok(LAW_CHANGES[i - 1].effective < LAW_CHANGES[i].effective, `nhóm tăng dần: ${LAW_CHANGES[i].effective}`);
for (const g of LAW_CHANGES) {
  ok(new Set(g.items.map((i) => i.label)).size === g.items.length, `${g.effective}: nhãn không trùng`);
  for (const item of g.items) {
    ok(!item.tab || tabs.has(item.tab), `${item.label}: tab ${item.tab} có trong TAB_GROUPS`);
    ok(item.tax in LAW_CHANGE_TAX_LABELS, `${item.label}: sắc thuế`);
  }
}
for (const d of LAW_DRAFTS) ok(/dự kiến/i.test(`${d.label} ${d.after} ${d.affects}`), `dự thảo phải ghi "dự kiến": ${d.label}`);

ok(!isEffective('2027-01-01', new Date(2026, 11, 31, 23, 59)), '31/12/2026 23:59 chưa hiệu lực');
ok(isEffective('2027-01-01', new Date(2027, 0, 1)), '01/01/2027 00:00 hiệu lực');
// Quy định có thời hạn: xăng 0% từ 01/11/2026 đến hết 31/3/2027
const petrolCut = LAW_CHANGES.find((g) => g.effective === '2026-11-01')!;
const status = (y: number, m: number, d: number, h = 23) => lawStatus(petrolCut, new Date(y, m - 1, d, h));
ok(status(2026, 10, 31) === 'Còn 1 ngày', 'xăng 0%: hôm trước');
ok(status(2026, 11, 1, 0) === 'Đang áp dụng' && status(2027, 3, 31) === 'Đang áp dụng', 'xăng 0%: ngày đầu và ngày cuối');
ok(status(2027, 4, 1, 0) === 'Đã hết hạn', 'xăng 0%: sau ngày cuối');
ok(lawStatus({ effective: '2027-01-01' }, new Date(2026, 11, 24, 23, 59)) === 'Còn 8 ngày', '24/12 đến 01/01 là 8 ngày');
// Đếm lùi xa: trên 366 ngày ghi số năm (chia 365, làm tròn xuống)
// 2027 không nhuận: 01/01/2027 cách 01/01/2028 đúng 365 ngày, cách 31/12/2025 366 ngày, cách 30/12/2025 367 ngày
ok(lawStatus({ effective: '2027-01-01' }, new Date(2025, 11, 31)) === 'Còn 366 ngày', '366 ngày vẫn ghi ngày');
ok(lawStatus({ effective: '2027-01-01' }, new Date(2025, 11, 30)) === 'Còn 1 năm', '367 ngày ghi năm');
// 25/12/2026 -> 01/01/2031: 7 + 365 + 366 + 365 + 365 = 1468 ngày = 4 năm
ok(lawStatus({ effective: '2031-01-01' }, new Date(2026, 11, 25)) === 'Còn 4 năm', 'mốc 2031');
ok(parseLocalDate('2027-03-01').getDate() === 1, 'giờ địa phương');
ok(formatViDate('2027-03-01') === '01/03/2027', 'dd/mm/yyyy');

// Đối chiếu chuỗi với engine
const item = (date: string, label: string) => {
  const found = LAW_CHANGES.find((g) => g.effective === date)?.items.find((i) => i.label === label);
  assert.ok(found, `thiếu ${date} ${label}`);
  return found;
};
const vn = (v: number) => v.toLocaleString('vi-VN');
const tr = (v: number) => `${vn(v / 1e6)}tr`;
const pct = (r: number) => `${vn(Math.round(r * 1000) / 10)}%`;
const same = (a: string, b: string, msg: string) => { assert.equal(a, b, msg); n++; };
const d2026 = new Date(2026, 11, 31), d2027 = new Date(2027, 0, 1), d2028 = new Date(2028, 0, 1), d2031 = new Date(2031, 0, 1);

let c = item('2027-01-01', 'Lương tối thiểu vùng I');
same(c.before, `${vn(getRegionalMinimumWages(d2026)[1].wage)} đ`, 'LTTV trước');
same(c.after, `${vn(getRegionalMinimumWages(d2027)[1].wage)} đ`, 'LTTV sau');
c = item('2027-01-01', 'Trần đóng BHTN vùng I');
same(c.before, tr(getMaxUnemploymentInsuranceSalary(d2026)[1]), 'trần BHTN trước');
same(c.after, tr(getMaxUnemploymentInsuranceSalary(d2027)[1]), 'trần BHTN sau');
ok(c.affects.includes(`${vn((getMaxUnemploymentInsuranceSalary(d2027)[1] - getMaxUnemploymentInsuranceSalary(d2026)[1]) * 0.01)} đ`), 'đóng thêm tối đa 1%');
ok(item('2026-07-01', 'Trần đóng BHXH, BHYT').after.startsWith(tr(getMaxSocialInsuranceSalary(d2027))), 'trần BHXH');

for (const [date, label, id, when] of [
  ['2027-01-01', 'Bia, rượu từ 20 độ', 'beer', d2027],
  ['2027-01-01', 'Bia, rượu từ 20 độ', 'spirit-strong', d2027],
  ['2027-01-01', 'Rượu dưới 20 độ', 'spirit-light', d2027],
  ['2027-01-01', 'Nước giải khát có đường (trên 5 g/100 ml)', 'soft-drink', d2027],
  ['2027-01-01', 'Xe pick-up cabin kép, VAN đến 2.500 cm³', 'pickup-2500', d2027],
  ['2028-01-01', 'Bia, rượu từ 20 độ', 'beer', d2028],
  ['2028-01-01', 'Nước giải khát có đường (trên 5 g/100 ml)', 'soft-drink', d2028],
  ['2031-01-01', 'Bia, rượu từ 20 độ', 'beer', d2031],
  ['2031-01-01', 'Tiêu thụ đặc biệt ô tô điện đến 9 chỗ', 'ev-9', d2031],
] as const) {
  c = item(date, label);
  same(c.after, pct(getExciseRate(id, when).rate), `${label} ${date} sau`);
  same(c.before, pct(getExciseRate(id, new Date(when.getTime() - 86_400_000)).rate), `${label} ${date} trước`);
}
same(item('2027-01-01', 'Thuốc lá điếu').after, `${pct(getExciseRate('cigarette', d2027).rate)} + ${vn(getExciseRate('cigarette', d2027).absolute)} đ/bao`, 'thuốc lá 2027');
same(item('2028-01-01', 'Thuốc lá điếu: mức thu thêm mỗi bao').after, `${vn(getExciseRate('cigarette', d2028).absolute)} đ`, 'thuốc lá 2028');
for (const [date, when] of [['2026-11-01', new Date(2026, 10, 1)], ['2027-04-01', new Date(2027, 3, 1)]] as const) {
  c = item(date, 'Tiêu thụ đặc biệt xăng');
  const text = (at: Date) => getExciseRate('petrol', at).rate === 0
    ? '0%'
    : `${pct(getExciseRate('petrol', at).rate)} (E5 ${pct(getExciseRate('e5', at).rate)}, E10 ${pct(getExciseRate('e10', at).rate)})`;
  ok(c.after.startsWith(text(when)), `xăng ${date} sau`);
  same(c.before, text(new Date(when.getTime() - 86_400_000)), `xăng ${date} trước`);
}
for (const [label, id] of [['xăng', 'petrol'], ['dầu diesel', 'diesel'], ['dầu nhờn', 'lubricant']] as const) {
  c = item('2027-01-01', `Bảo vệ môi trường: ${label}`);
  same(c.after, `${vn(getEnvironmentTaxRate(id, d2027))} đ/lít`, `BVMT ${label} sau`);
  ok(c.before.startsWith(`${vn(getEnvironmentTaxRate(id, d2026))} đ`), `BVMT ${label} trước`);
}
c = item('2027-01-01', 'Hộ kinh doanh chọn nộp theo tỷ lệ % doanh thu');
same(c.before, `Đến ${getPercentageMethodMaxRevenue(2026) / 1e9} tỷ/năm`, 'HKD ngưỡng 2026');
same(c.after, `Đến ${getPercentageMethodMaxRevenue(2027) / 1e9} tỷ/năm`, 'HKD ngưỡng 2027');
ok(item('2027-01-01', 'Doanh nghiệp chọn nộp theo tỷ lệ % doanh thu').after.includes(`${PERCENTAGE_METHOD_LIMIT_2027 / 1e9} tỷ`), 'DN 10 tỷ');
ok(!BUSINESS_PIT_REDUCTION.years.includes(2028) && !CORPORATE_REDUCTION.years.includes(2028), 'giảm 30% hết từ 2028');
const company = (at: Date) => {
  const r = getEmployerInsuranceRates(at);
  return pct(r.socialInsurance + r.healthInsurance + r.unemploymentInsurance);
};
c = item('2027-02-01', 'Bảo hiểm phía công ty đóng');
same(c.before, company(new Date(2027, 0, 31)), 'công ty trước 02/2027');
same(c.after, company(new Date(2027, 1, 1)), 'công ty từ 02/2027');
same(item('2028-01-01', 'Bảo hiểm phía công ty đóng').after, company(d2028), 'công ty 2028');

const html = renderToString(React.createElement(TaxChangesOverview)).replace(/<!-- -->/g, '');
ok(html.includes('Thuế nào đổi, đổi bao nhiêu') && html.includes('aria-pressed="true"'), 'render tổng quan');
ok(html.includes(`href="${toolHref('excise-tax')}"`) && html.includes('Từ 01/01/2027') && !html.includes('Từ 01/07/2026'), 'mặc định từ 01/11/2026');
ok(!/\p{Extended_Pictographic}/u.test(html), 'không emoji');
ok(html.split('Chờ nghị quyết').length === 4, 'petrol and diesel rows plus the fuel figure carry the pending stamp');
ok(html.includes('0,45%') && html.includes('Thuế xăng dầu từ 01/01 đến 31/3/2027'), 'e-ID discount group and fuel draft shown by default');
const eid = LAW_CHANGES.find((g) => g.effective === '2026-08-15')!;
ok(lawStatus(eid, new Date(2027, 1, 28, 23)) === 'Đang áp dụng' && lawStatus(eid, new Date(2027, 2, 1)) === 'Đã hết hạn', 'e-ID discount ends 28/02/2027');

// Modal luật: các mốc thay đổi
const modal = renderToString(React.createElement(LawInfoModal, { isOpen: true, onClose: () => {} }));
ok(modal.includes('Luật thuế, bảo hiểm: các mốc thay đổi'), 'tiêu đề modal');
ok(modal.includes('Từ 01/01/2027'), 'khối 2027');
for (const i of LAW_CHANGES.find((g) => g.effective === '2027-01-01')!.items) {
  const shown = ['wage', 'insurance', 'business', 'vat'].includes(i.tax);
  ok(modal.includes(i.label) === shown, `modal ${shown ? 'có' : 'không có'}: ${i.label}`);
}
ok(modal.includes('04/5/2027 (30/4 đến 03/5 là ngày nghỉ)'), 'hạn quyết toán cá nhân kỳ 2026');

// Tiêu đề Lịch sử luật bao cả thuế và bảo hiểm; cột năm 2027 của tab Năm
ok(renderToString(React.createElement(TaxLawHistory)).includes('Lịch sử luật thuế và bảo hiểm'), 'tiêu đề lịch sử');
const column = (year: 2025 | 2026 | 2027) => renderToString(React.createElement(ScenarioColumn, {
  scenario: { id: `${year}`, name: `Năm ${year}`, year, months: [], bonusMonths: [], dependents: 0, hasInsurance: true, region: 1 },
  onChange: () => {},
}));
ok(column(2025).includes('Luật cũ (7 bậc)'), 'cột 2025');
ok(column(2026).includes('Luật mới từ 01/01/2026 (5 bậc)'), 'cột 2026');
ok(column(2027).includes('Biểu thuế 5 bậc, trần BHTN 2027'), 'cột 2027');

// Chữ ghi cứng và class nút đã sửa (quét mã nguồn)
const source = (p: string) => readFileSync(`src/${p}`, 'utf8');
const texts: [string, string, string?][] = [
  ['app/tinh-thue/ToolsApp.tsx', 'TOOL_META[activeTab].h1', 'Tính thuế TNCN 2026'],
  ['app/tinh-thue/ToolsApp.tsx', 'aria-label="Breadcrumb"', 'Quy định hiện hành'],
  ['components/Header.tsx', 'Thay đổi luật', 'Thay đổi 2026'],
  ['components/OvertimeCalculator/OvertimeCalculator.tsx', '"Từ 2026"', '2026 (hiện hành)'],
  ['components/SeveranceCalculator/SeveranceCalculator.tsx', '(từ kỳ tính thuế 2026)'],
  ['components/TaxPlanningSimulator/TaxPlanningSimulator.tsx', 'Thuế hiện hành/tháng', 'Thuế 2026/tháng'],
  ['components/HouseholdBusinessTaxCalculator/HouseholdBusinessTaxCalculator.tsx', 'Thêm hoạt động', 'btn-secondary'],
  ['components/RentalIncomeTaxCalculator/RentalIncomeTaxCalculator.tsx', 'Thêm tài sản', 'btn-secondary'],
];
for (const [file, has, gone] of texts) {
  ok(source(file).includes(has), `${file}: có "${has}"`);
  if (gone) ok(!source(file).includes(gone), `${file}: bỏ "${gone}"`);
}

console.log(`lawChanges golden OK: ${n} asserts`);
