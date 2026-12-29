// Smoke render (SSR) các component UI đã sửa: không lỗi runtime, không emoji, chữ tiếng Việt, a11y cơ bản.
// Chạy: npm run test:golden (hoặc node --import tsx scripts/golden/<file> từ thư mục gốc)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { DEFAULT_SNAPSHOT } from '@/lib/snapshotTypes';
import { UNSAVED_TABS } from '@/lib/tabCatalog';
import SaveDialog from '@/components/SaveShare/SaveDialog';
import QRCodeModal from '@/components/SaveShare/QRCodeModal';
import ImportExportSection from '@/components/SaveShare/ImportExportSection';
import NamedSavesSection from '@/components/SaveShare/NamedSavesSection';
import ShareSection from '@/components/SaveShare/ShareSection';
import SaveSharePanel from '@/components/SaveShare/SaveSharePanel';
import { KeyboardShortcuts, ShortcutHelpHint } from '@/components/ui/KeyboardShortcuts';
import LoadingSpinner, { TabLoadingSkeleton, ChartLoadingSkeleton, ResultLoadingSkeleton } from '@/components/ui/LoadingSpinner';
import { OfflineIndicator } from '@/components/ui/OfflineIndicator';
import { PWAUpdatePrompt } from '@/components/ui/PWAUpdatePrompt';
import NotFound from '@/app/not-found';

const noop = () => {};
const r = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '');
const emoji = /\p{Extended_Pictographic}/u;

const dialog = r(<SaveDialog snapshot={DEFAULT_SNAPSHOT} onSave={noop} onClose={noop} />);
assert.ok(dialog.includes('role="dialog"') && dialog.includes('aria-modal="true"') && dialog.includes('aria-labelledby="save-dialog-title"'));
assert.ok(dialog.includes('id="save-dialog-label"') && dialog.includes('for="save-dialog-label"'));
assert.ok(!/id="label"|id="description"/.test(dialog), 'id riêng, không trùng chung');

const qr = r(<QRCodeModal url="https://thue.1devops.io/tinh-thue/" onClose={noop} />);
assert.ok(qr.includes('role="dialog"') && qr.includes('aria-modal="true"') && qr.includes('aria-label="Đóng"'));

const share = r(<ShareSection snapshot={DEFAULT_SNAPSHOT} />);
assert.ok(share.includes('Sao chép') && !/\bCopy\b|Đã copy/.test(share), 'chính tả "Sao chép"');
assert.ok(share.includes('for="share-url"') && share.includes('id="share-url"'));

const io = r(<ImportExportSection />);
assert.ok(io.includes('Xuất file JSON') && io.includes('Chọn file'));

const saves = r(<NamedSavesSection currentSnapshot={DEFAULT_SNAPSHOT} onLoadSnapshot={noop} onClose={noop} />);
assert.ok(saves.includes('Lưu tính toán hiện tại'));

const panel = r(<SaveSharePanel snapshot={DEFAULT_SNAPSHOT} onLoadSnapshot={noop} onClose={noop} />);
// Tools that keep their inputs to themselves say so, instead of promising a link with the result in it
const localPanel = r(<SaveSharePanel snapshot={{ ...DEFAULT_SNAPSHOT, activeTab: 'payroll-batch' }} onLoadSnapshot={noop} onClose={noop} />);
assert.ok(localPanel.includes('không kèm số bạn đã nhập') && !localPanel.includes('xem kết quả tính thuế của bạn'));
assert.ok(!panel.includes('không kèm số bạn đã nhập') && panel.includes('xem kết quả tính thuế của bạn'));
// The list follows ToolsApp: a tool rendered without shared or tab state is either listed or has no inputs to lose
const NO_INPUTS = ['table', 'tax-changes', 'tax-history', 'tax-calendar'];
const blocks = [...readFileSync('src/app/tinh-thue/ToolsApp.tsx', 'utf8').matchAll(/\{activeTab === '([a-z-]+)' && \(([\s\S]*?)\n        \)\}/g)];
assert.ok(blocks.length >= 50);
assert.deepEqual(
  blocks.filter(([, id, body]) => !/State\b/.test(body) && !NO_INPUTS.includes(id)).map(([, id]) => id).sort(),
  [...UNSAVED_TABS].sort(),
);
assert.ok(panel.includes('aria-pressed="true"'), 'tab đang chọn có aria-pressed');

// Bảng phím tắt đóng lúc đầu → không render; gợi ý chỉ hiện trên màn hình lớn có chuột
assert.equal(r(<KeyboardShortcuts onTabChange={noop} onSave={noop} onToggleDarkMode={noop} totalTabs={9} />), '');
// The hint is decided after mount (once per browser), so the static HTML must not contain it
assert.equal(r(<ShortcutHelpHint />), '');
assert.ok(readFileSync('src/components/ui/KeyboardShortcuts.tsx', 'utf8').includes('hidden md:[@media(pointer:fine)]:block'));

const spin = r(<LoadingSpinner />) + r(<TabLoadingSkeleton />) + r(<ChartLoadingSkeleton />) + r(<ResultLoadingSkeleton />);
assert.ok(!/Loading/.test(spin) && spin.includes('aria-label="Đang tải..."'));
assert.ok(!/class="grid md:/.test(spin), 'grid có grid-cols-1 ở base');

assert.equal(r(<OfflineIndicator />), '', 'SSR không đọc navigator.onLine (tránh lệch hydrate)');
assert.equal(r(<PWAUpdatePrompt />), '');

const nf = r(<NotFound />);
assert.ok(!emoji.test(nf), '404 không emoji');
assert.ok(!/gradient|blue-|purple-/.test(nf), '404 bỏ gradient/màu cũ');
// next/link drops the trailing slash outside a build, so it is optional here
for (const slug of ['', '/luong-gross-net', '/luong-tang-ca', '/thue-thuong-tet', '/thay-doi-thue-2027', '/quyet-toan-thue-tncn']) {
  assert.match(nf, new RegExp(`href="/tinh-thue${slug}/?"`), `tool link ${slug}`);
}
assert.ok(nf.includes('2026 ⇄ 2027') && nf.includes('Thuế nào đổi từ 2027'));
assert.ok(nf.includes('bg-paper') && nf.includes('border-line') && nf.includes('text-primary-700'));

for (const [name, html] of Object.entries({ dialog, qr, share, io, saves, panel, spin })) {
  assert.ok(!emoji.test(html), `${name}: không emoji`);
}
console.log('UI RENDER OK');
