'use client';

import { useEffect, useState } from 'react';

/** Hôm nay, chỉ có sau khi mount: trang dựng sẵn lúc build nên lần render đầu trả null (tránh lệch hydrate) */
export function useToday(): Date | null {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);
  return today;
}
