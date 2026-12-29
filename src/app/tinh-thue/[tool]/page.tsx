import { ToolPage, toolMetadata } from '../toolPage';
import { TAB_GROUPS } from '@/lib/tabCatalog';
import { TOOL_META, tabFromPath } from '@/lib/toolPages';

export const dynamicParams = false;

export function generateStaticParams() {
  // The calculator is /tinh-thue/ itself, its slug is empty
  return TAB_GROUPS.flatMap((g) => g.tabs)
    .filter((t) => TOOL_META[t.id].slug)
    .map((t) => ({ tool: TOOL_META[t.id].slug }));
}

type Props = { params: Promise<{ tool: string }> };

const tabOf = async (params: Props['params']) => tabFromPath(`/tinh-thue/${(await params).tool}/`)!;

export async function generateMetadata({ params }: Props) {
  return toolMetadata(await tabOf(params));
}

export default async function Page({ params }: Props) {
  return <ToolPage tab={await tabOf(params)} />;
}
