// Server side of one tool page: metadata, JSON-LD and the client app with that tool preselected
import type { Metadata } from 'next';
import ToolsApp from './ToolsApp';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { getTabInfo, type TabType } from '@/lib/tabCatalog';
import { TOOL_CONTENT } from '@/lib/toolPageContent';
import { TOOL_META, toolPath } from '@/lib/toolPages';

// openGraph and twitter replace the root layout's objects as a whole, so every field is repeated here
export function toolMetadata(tab: TabType): Metadata {
  const { title } = TOOL_META[tab];
  const description = TOOL_CONTENT[tab].lede;
  const url = SITE_URL + toolPath(tab);
  const image = { url: '/og-2027.png', width: 1200, height: 630, alt: `${SITE_NAME}: ${title}` };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, type: 'website', locale: 'vi_VN', images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export function ToolPage({ tab }: { tab: TabType }) {
  const crumbs = [
    { name: 'Trang chủ', path: '/' },
    { name: 'Tính thuế', path: toolPath('calculator') },
    ...(tab === 'calculator' ? [] : [{ name: getTabInfo(tab)!.label, path: toolPath(tab) }]),
  ];
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE_URL + c.path })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: TOOL_CONTENT[tab].faq.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ];
  return (
    <>
      {schemas.map((schema) => (
        <script key={schema['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      ))}
      <ToolsApp initialTab={tab} />
    </>
  );
}
