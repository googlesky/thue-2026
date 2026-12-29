// Golden: one static URL per tool. Slugs are permanent (GitHub Pages has no 301), old hash links keep working.
import assert from 'node:assert/strict';
import { TOOL_META, toolPath, toolHref, tabFromPath, parseToolLocation } from '@/lib/toolPages';
import { TAB_GROUPS, type TabType } from '@/lib/tabCatalog';
import { encodeSnapshot, decodeSnapshot, generateShareURL } from '@/lib/snapshotCodec';
import { DEFAULT_SNAPSHOT, type CalculatorSnapshot } from '@/lib/snapshotTypes';
import sitemap from '@/app/sitemap';

const tabs = TAB_GROUPS.flatMap((g) => g.tabs.map((t) => t.id));
const unique = (values: string[], what: string) => assert.equal(new Set(values).size, values.length, `${what} must be unique`);

// Table: 51 tools, pinned slugs, unique titles and H1
assert.equal(tabs.length, 51);
assert.deepEqual(Object.keys(TOOL_META).sort(), [...tabs].sort());
const metas = tabs.map((t) => TOOL_META[t]);
assert.deepEqual(metas.map((m) => m.slug).filter(Boolean).sort(), (
  'ai-phai-quyet-toan-thue bang-luong-nhieu-nguoi bao-cao-thue-tncn bao-hiem-xa-hoi bieu-thue-tncn chi-phi-tuyen-dung freelancer-hay-nhan-vien giam-tru-vo-chong ' +
  'han-nop-thue hiep-dinh-thue ke-hoach-luong-12-thang khau-tru-thue-tai-nguon le-phi-truoc-ba lich-nop-thue ' +
  'lich-su-luat-thue luong-gross-net luong-huu luong-tang-ca luong-toi-thieu-vung phieu-luong quyet-toan-thue-tncn ' +
  'so-sanh-hinh-thuc-kinh-doanh so-sanh-offer-luong so-sanh-thue-theo-nam thay-doi-thue-2027 thu-nhap-mien-thue ' +
  'thu-nhap-nhieu-nguon thue-ban-nha-dat thue-bao-ve-moi-truong thue-cho-thue-nha thue-chung-khoan ' +
  'thue-dat-phi-nong-nghiep thue-esop thue-gtgt thue-ho-kinh-doanh thue-nguoi-nuoc-ngoai thue-nhap-khau ' +
  'thue-ten-mien-bien-so-carbon thue-thu-nhap-khac thue-thuong-tet thue-tien-ma-hoa thue-tieu-thu-dac-biet thue-tndn ' +
  'thue-vang-mieng thue-youtube-tiktok tien-cham-nop-thue tong-hop-thu-nhap-nam tro-cap-that-nghiep tro-cap-thoi-viec vay-mua-nha'
).split(' '));
assert.equal(TOOL_META.calculator.slug, '');
for (const m of metas) {
  assert.match(m.slug, /^[a-z0-9-]*$/);
  assert.ok(m.title.length <= 60, `title too long: ${m.title}`);
}
unique(metas.map((m) => m.slug), 'slug');
unique(metas.map((m) => m.title), 'title');
unique(metas.map((m) => m.h1), 'h1');

// Titles must not promise what the tool does not do
assert.equal(TOOL_META['other-income'].title, 'Thuế cổ tức, chứng khoán, trúng thưởng, cho thuê');
assert.equal(TOOL_META['other-income'].h1, 'Thuế các khoản thu nhập khác');
assert.equal(TOOL_META['esop-calculator'].title, 'Tính thuế khi bán cổ phiếu ESOP, cổ phiếu thưởng');
assert.equal(TOOL_META.severance.title, 'Thuế và ước tính trợ cấp thôi việc, BHXH một lần');

// Paths
assert.equal(toolPath('calculator'), '/tinh-thue/');
assert.equal(toolPath('gross-net'), '/tinh-thue/luong-gross-net/');
assert.equal(toolHref('gross-net'), '/tinh-thue/luong-gross-net/');
for (const tab of tabs) {
  const p = toolPath(tab);
  for (const variant of [p, p.slice(0, -1), `/base${p}`, `/base${p.slice(0, -1)}`]) {
    assert.equal(tabFromPath(variant), tab, variant);
  }
}
for (const p of ['/', '/tinh-thue-khac/', '/tinh-thue/khong-co/', '/tinh-thue/luong-huu/x/']) assert.equal(tabFromPath(p), null, p);

// The only place that understands tool URLs
const table: [string, string, TabType | null, string | null][] = [
  ['/tinh-thue/', '', 'calculator', null],
  ['/tinh-thue/', '#gross-net', 'gross-net', null],
  ['/tinh-thue', '#gross-net~ABC', 'gross-net', 'ABC'],
  ['/tinh-thue/', '#~ABC', 'calculator', 'ABC'],
  ['/tinh-thue/', '#s=ABC', 'calculator', 'ABC'],
  ['/tinh-thue/luong-gross-net/', '#~ABC', 'gross-net', 'ABC'],
  ['/tinh-thue/luong-gross-net/', '#overtime', 'gross-net', null],
  ['/tinh-thue/luong-gross-net/', '#overtime~ABC', 'gross-net', 'ABC'],
  ['/tinh-thue/khong-co/', '#gross-net', null, null],
  ['/tinh-thue/', '#khong-co', 'calculator', null],
];
for (const [path, hash, tab, encoded] of table) {
  assert.deepEqual(parseToolLocation(path, hash), tab && { tab, encoded }, `${path}${hash}`);
}

// Share links
(globalThis as any).window = { location: { origin: 'https://thue.1devops.io', pathname: '/tinh-thue/' } };
const custom: CalculatorSnapshot = {
  ...DEFAULT_SNAPSHOT,
  activeTab: 'gross-net',
  sharedState: { ...DEFAULT_SNAPSHOT.sharedState, grossIncome: 45_000_000, dependents: 2 },
};
const url = generateShareURL(custom);
const prefix = 'https://thue.1devops.io/tinh-thue/luong-gross-net/#~';
assert.ok(url.startsWith(prefix), url);
const back = decodeSnapshot(url.slice(prefix.length))!;
assert.equal(back.sharedState.grossIncome, 45_000_000);
assert.equal(back.sharedState.dependents, 2);
assert.equal(generateShareURL({ ...DEFAULT_SNAPSHOT, activeTab: 'gross-net' }), 'https://thue.1devops.io/tinh-thue/luong-gross-net/');
assert.equal(generateShareURL({ ...DEFAULT_SNAPSHOT, activeTab: 'calculator' }), 'https://thue.1devops.io/tinh-thue/');

// A link made in the old format still decodes
const old = parseToolLocation('/tinh-thue', `#gross-net~${encodeSnapshot(custom)}`)!;
assert.equal(old.tab, 'gross-net');
assert.equal(decodeSnapshot(old.encoded!)!.sharedState.grossIncome, 45_000_000);

// Sitemap
const urls = sitemap().map((e) => e.url);
assert.equal(urls.length, 52);
unique(urls, 'sitemap url');
assert.ok(urls.every((u) => u.startsWith('https://thue.1devops.io/') && u.endsWith('/')));
for (const tab of tabs) assert.ok(urls.includes(`https://thue.1devops.io${toolPath(tab)}`), tab);

console.log('tool pages OK');
