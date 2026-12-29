// The four comparison screens: money verdict first, then the figure, then the detail table.
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SalaryComparison from '@/components/SalaryComparison/SalaryComparison';
import YearlyComparison from '@/components/YearlyComparison/YearlyComparison';
import FreelancerComparison from '@/components/FreelancerComparison/FreelancerComparison';
import { BusinessFormComparison } from '@/components/BusinessFormComparison/BusinessFormComparison';
import { EXAMPLE_OFFERS } from '@/lib/salaryComparisonCalculator';
import { DEFAULT_BUSINESS_FORM_COMPARISON_STATE } from '@/lib/snapshotTypes';

let n = 0;
const ok = (v: unknown, msg: string) => { assert.ok(v, msg); n++; };
// Verdicts keep the unit glued to the number with a no-break space
const html = (el: React.ReactElement) => renderToStaticMarkup(el).replace(/\u00a0/g, ' ');
const verdictOf = (s: string) => s.slice(s.indexOf('>Kết luận<'), s.indexOf('<figure'));
const business = (patch = {}) => html(
  <BusinessFormComparison tabState={{ ...DEFAULT_BUSINESS_FORM_COMPARISON_STATE, year: 2026, ...patch }} />
);

const screens = {
  salary: html(<SalaryComparison tabState={{ companies: EXAMPLE_OFFERS, useNewLaw: true }} />),
  yearly: html(<YearlyComparison />),
  freelancer: html(<FreelancerComparison />),
  business: business(),
};
for (const [name, s] of Object.entries(screens)) {
  const [verdict, figure, table] = ['>Kết luận<', '<figure', '<table'].map((x) => s.indexOf(x));
  ok(verdict >= 0 && figure > verdict && table > figure, `${name}: verdict, then figure, then table`);
  ok(!s.includes('bg-gradient'), `${name}: no gradient`);
  ok(!/NaN|undefined|Infinity/.test(s), `${name}: no broken numbers`);
}

const salary = verdictOf(screens.salary);
ok(salary.includes('Công ty A thực nhận cả năm nhiều hơn Công ty B 11.736.000 đ, dù lương tháng về tài khoản của Công ty B cao hơn 3.222.000 đ.'), 'offer verdict, word for word');
const empty = html(<SalaryComparison />);
ok(empty.includes('Nhập lương hai công ty, hoặc xem một ví dụ.') && empty.includes('Điền ví dụ'), 'empty state invites an example');
ok(!empty.includes('<figure'), 'empty state draws nothing');

ok(/thuế năm 2026 thấp hơn năm 2025/.test(verdictOf(screens.yearly)), 'yearly verdict in money');
ok(/thực nhận nhiều hơn .+ đ\/tháng/.test(verdictOf(screens.freelancer)), 'freelancer verdict in money');

// Only freelancer and household deduct expenses, so the verdict has to say the bases differ
const biz = verdictOf(screens.business);
ok(biz.includes('chưa ngang nền') && biz.includes('30% doanh thu'), 'uneven base stated in the verdict');
ok(!verdictOf(business({ expenseRatio: 0 })).includes('ngang nền'), 'no caveat without expenses');
ok(!business({ expenseRatio: 0 }).includes('Chi phí tự chịu</span>'), 'no expense legend at 0%');
ok(verdictOf(business({ expenseRatio: 1 })).includes('lỗ 1.366.200 đ'), 'a negative runner-up is called a loss');
const huge = business({ annualRevenue: 50_000_000_000, expenseRatio: 1 });
ok(!/NaN|Infinity|width:-/.test(huge), '50 bn revenue, 100% expenses: no broken bar');

console.log(`compare-b-render: ${n} asserts OK`);
