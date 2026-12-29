import { ToolPage, toolMetadata } from './toolPage';

export const metadata = toolMetadata('calculator');

export default function Page() {
  return <ToolPage tab="calculator" />;
}
