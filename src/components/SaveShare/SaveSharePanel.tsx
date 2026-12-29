'use client';

import { useState, useCallback } from 'react';
import { CalculatorSnapshot } from '@/lib/snapshotTypes';
import { UNSAVED_TABS } from '@/lib/tabCatalog';
import ShareSection from './ShareSection';
import NamedSavesSection from './NamedSavesSection';
import ImportExportSection from './ImportExportSection';

interface SaveSharePanelProps {
  snapshot: CalculatorSnapshot;
  onLoadSnapshot: (snapshot: CalculatorSnapshot) => void;
  onClose: () => void;
}

type TabType = 'share' | 'saves' | 'importexport';

export default function SaveSharePanel({ snapshot, onLoadSnapshot, onClose }: SaveSharePanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>('share');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleImportSuccess = useCallback(() => {
    setRefreshKey(prev => prev + 1);
  }, []);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 z-40"
        onClick={onClose}
      />

      {/* Panel - Full screen on mobile, dropdown on desktop */}
      <div className="fixed inset-4 sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 w-auto sm:w-96 bg-white rounded-xl shadow-xl border border-line z-50 max-h-[calc(100vh-2rem)] sm:max-h-[80vh] overflow-hidden flex flex-col">
        {/* Header with tabs */}
        <div className="border-b bg-primary-50">
          <div className="flex items-center justify-between p-4 pb-0">
            <h3 className="font-bold text-primary-700">Lưu & Chia sẻ</h3>
            <button
              onClick={onClose}
              className="text-primary-400 hover:text-primary-600 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              title="Đóng"
              aria-label="Đóng panel lưu và chia sẻ"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b">
            <button
              type="button"
              aria-pressed={activeTab === 'share'}
              onClick={() => setActiveTab('share')}
              className={`flex-1 px-4 py-3 font-medium text-sm transition-colors ${
                activeTab === 'share'
                  ? 'text-primary-700 border-b-2 border-primary-600'
                  : 'text-primary-500 hover:text-primary-700'
              }`}
            >
              Chia sẻ
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'saves'}
              onClick={() => setActiveTab('saves')}
              className={`flex-1 px-4 py-3 font-medium text-sm transition-colors ${
                activeTab === 'saves'
                  ? 'text-primary-700 border-b-2 border-primary-600'
                  : 'text-primary-500 hover:text-primary-700'
              }`}
            >
              Đã lưu
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'importexport'}
              onClick={() => setActiveTab('importexport')}
              className={`flex-1 px-4 py-3 font-medium text-sm transition-colors ${
                activeTab === 'importexport'
                  ? 'text-primary-700 border-b-2 border-primary-600'
                  : 'text-primary-500 hover:text-primary-700'
              }`}
            >
              Xuất/Nhập
            </button>
          </div>
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab !== 'importexport' && UNSAVED_TABS.has(snapshot.activeTab) && (
            <p className="mx-4 mt-4 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-primary-600">
              Với công cụ này, link và bản lưu chỉ mở đúng trang, không kèm số bạn đã nhập. Muốn gửi kết quả, hãy chụp màn hình.
            </p>
          )}
          {activeTab === 'share' && <ShareSection snapshot={snapshot} />}
          {activeTab === 'saves' && (
            <NamedSavesSection
              key={refreshKey}
              currentSnapshot={snapshot}
              onLoadSnapshot={onLoadSnapshot}
              onClose={onClose}
            />
          )}
          {activeTab === 'importexport' && <ImportExportSection onImportSuccess={handleImportSuccess} />}
        </div>
      </div>
    </>
  );
}
