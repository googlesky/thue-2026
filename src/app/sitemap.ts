import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { TAB_GROUPS } from '@/lib/tabCatalog';
import { toolPath } from '@/lib/toolPages';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const entry = (path: string, priority: number) => ({
    url: SITE_URL + path,
    lastModified,
    changeFrequency: 'weekly' as const,
    priority,
  });

  return [
    entry('/', 1),
    ...TAB_GROUPS.flatMap((g) => g.tabs).map((t) => entry(toolPath(t.id), t.id === 'calculator' ? 0.9 : 0.7)),
  ];
}
