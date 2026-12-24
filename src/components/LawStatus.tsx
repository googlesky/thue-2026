'use client';

import { useToday } from '@/hooks/useToday';
import { lawStatus, type LawChangeGroup } from '@/lib/lawChanges';

/** Trạng thái một mốc hiệu lực so với hôm nay */
export default function LawStatus({ group }: { group: Pick<LawChangeGroup, 'effective' | 'until'> }) {
  const today = useToday();
  // Giữ chiều cao khi chưa mount để bố cục không nhảy
  return (
    <span className="inline-block min-h-[1rem] text-xs font-semibold text-primary-500 whitespace-nowrap">
      {today ? lawStatus(group, today) : ''}
    </span>
  );
}
