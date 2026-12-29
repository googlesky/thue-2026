'use client';

import { YearScenario, MonthlyEntry } from '@/lib/yearlyTaxCalculator';
import MonthlyInputGrid from './MonthlyInputGrid';
import { useEffect, useState } from 'react';

interface ScenarioColumnProps {
  scenario: YearScenario;
  onChange: (scenario: YearScenario) => void;
  showDetails?: boolean; // Chế độ tùy chỉnh: mở sẵn và cho sửa từng tháng
}

export default function ScenarioColumn({
  scenario,
  onChange,
  showDetails = false,
}: ScenarioColumnProps) {
  const [isExpanded, setIsExpanded] = useState(showDetails);

  // Sync isExpanded với showDetails khi prop thay đổi
  useEffect(() => {
    setIsExpanded(showDetails);
  }, [showDetails]);

  const handleMonthsChange = (months: MonthlyEntry[], bonusMonths: MonthlyEntry[]) => {
    onChange({
      ...scenario,
      months,
      bonusMonths,
    });
  };

  return (
    <div className="min-w-0 border border-line rounded-[10px] overflow-hidden">
      {/* Header */}
      <div className="bg-primary-50 px-4 py-3 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-lg">{scenario.name}</h3>
          <div className="text-xs text-primary-500">
            {scenario.year === 2025
              ? 'Luật cũ (7 bậc)'
              : scenario.year === 2027
                ? 'Biểu thuế 5 bậc, trần BHTN 2027'
                : 'Luật mới từ 01/01/2026 (5 bậc)'}
          </div>
        </div>
      </div>

      {/* Toggle Details */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full min-h-[44px] px-4 py-2 text-sm text-primary-500 hover:bg-primary-50 flex items-center justify-center gap-1 border-t border-line"
      >
        {isExpanded ? (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
            Ẩn chi tiết
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
            Xem chi tiết
          </>
        )}
      </button>

      {/* Monthly Input Grid */}
      {isExpanded && (
        <div className="p-4 border-t border-line bg-white">
          <MonthlyInputGrid
            months={scenario.months}
            bonusMonths={scenario.bonusMonths}
            onChange={handleMonthsChange}
            year={scenario.year}
            disabled={!showDetails}
          />
        </div>
      )}
    </div>
  );
}
