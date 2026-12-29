// CompareBars and Verdict: static markup only.
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CompareBars, Verdict } from '@/components/ui/CompareBars';

let n = 0;
const ok = (v: unknown, msg: string) => { assert.ok(v, msg); n++; };
const eq = (a: unknown, b: unknown, msg: string) => { assert.deepEqual(a, b, msg); n++; };
const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const widths = (s: string) => [...s.matchAll(/[";]width:([\d.]+)%/g)].map((m) => Number(m[1]));
const row = (label: string, value: number, extra = {}) => ({ label, segments: [{ key: 'v', value }], ...extra });

const basic = html(<CompareBars caption="So sánh" rows={[row('A', 200), row('B', 50), row('C', 0)]} />);
eq(widths(basic), [100, 25], 'width = value / max, no bar for 0');
ok(/<figure[^>]*>.*<figcaption class="sr-only">So sánh<\/figcaption>/.test(basic) && basic.includes('<ul'), 'figure, caption, list');
ok(basic.includes('200 đ') && basic.includes('0 đ'), 'numbers printed as text');
ok(basic.includes('aria-hidden="true"'), 'bars hidden from screen readers');
eq(widths(html(<CompareBars caption="c" rows={[row('A', 50)]} max={200} />)), [25], 'explicit max');
eq(widths(html(<CompareBars caption="c" rows={[row('A', 0)]} />)), [], 'all zero: no bar, no NaN');
ok(html(<CompareBars caption="c" rows={[row('A', 12_345_678_900)]} />).includes('12.345.678.900 đ'), 'thousands separators');

const emph = html(<CompareBars caption="c" rows={[row('A', 2), row('B', 1, { emphasis: true })]} />);
ok(emph.includes('bg-primary-300') && emph.includes('bg-primary-600'), 'emphasis: others are lighter');

const delta = (d: number, better: 'higher' | 'lower') => html(<CompareBars caption="c" better={better} rows={[row('A', 10, { delta: d })]} />);
for (const [d, better, cls, sign] of [
  [1_000, 'higher', 'text-rise', '▲ +1.000 đ'],
  [-1_000, 'higher', 'text-seal', '▼ −1.000 đ'],
  [1_000, 'lower', 'text-seal', '▲ +1.000 đ'],
  [-1_000, 'lower', 'text-rise', '▼ −1.000 đ'],
] as const) {
  const s = delta(d, better);
  ok(s.includes(sign) && s.includes(cls) && !s.includes(cls === 'text-rise' ? 'text-seal' : 'text-rise'), `delta ${d} ${better}`);
}
const same = delta(0, 'higher');
ok(same.includes('bằng nhau') && !same.includes('▲') && !same.includes('▼') && !/text-(rise|seal)/.test(same), 'delta 0');

const stacked = html(
  <CompareBars
    caption="c"
    legend={[{ key: 'sure', label: 'Chắc chắn' }, { key: 'wait', label: 'Chờ nghị quyết' }]}
    rows={[{ label: 'Xăng', segments: [{ key: 'sure', value: 75 }, { key: 'wait', value: 25, pending: true }] }]}
  />,
);
eq(widths(stacked), [75, 25], 'stacked widths');
ok(stacked.includes('100 đ'), 'row value = sum of segments');
eq((stacked.match(/repeating-linear-gradient/g) ?? []).length, 2, 'pending: striped bar and striped legend swatch');
eq((stacked.match(/>Chờ nghị quyết</g) ?? []).length, 1, 'legend names the pending segment');
ok(stacked.includes('title="Chờ nghị quyết: 25 đ"'), 'segment title');
ok(/class="sr-only">Chắc chắn: 75 đ; Chờ nghị quyết: 25 đ</.test(stacked), 'split readable by screen readers');
ok(!stacked.includes('bg-gradient'), 'no gradient classes');

const marked = html(<CompareBars caption="c" rows={[row('A', 50)]} marker={{ value: 100, label: 'Lương hiện tại' }} />);
ok(marked.includes('Lương hiện tại: 100 đ'), 'marker label and number');
eq(widths(marked), [50], 'marker takes part in the scale');
ok(marked.includes('left:100%'), 'marker position');

const custom = html(<CompareBars caption="c" format={(v) => `${v}%`} rows={[row('2027', 70, { note: 'ghi chú', value: 70 })]} />);
ok(custom.includes('70%') && custom.includes('ghi chú') && !custom.includes(' đ'), 'format and note');

const verdict = html(<Verdict why="Vì sao">Công ty A hơn</Verdict>);
ok(verdict.includes('aria-live="polite"') && verdict.includes('Kết luận') && verdict.includes('Công ty A hơn') && verdict.includes('Vì sao'), 'verdict');

console.log(`compare-bars: ${n} ca đạt`);
