'use client';

import { useToday } from '@/hooks/useToday';
import { lawStatus, type LawChangeGroup, type LawChangeItem } from '@/lib/lawChanges';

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

/** Stamp for a change that still awaits a legal document; disappears after item.until */
export function LawPending({ item }: { item: Pick<LawChangeItem, 'pending' | 'until'> }) {
  const today = useToday();
  const { pending, until } = item;
  if (!pending || (today && until && lawStatus({ effective: until, until }, today) === 'Đã hết hạn')) return null;
  return <span className="stamp stamp-flat ml-2 align-middle">{pending}</span>;
}
