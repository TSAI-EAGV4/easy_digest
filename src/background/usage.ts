import { hostedTokenProvider } from './account';
import { recordHostedUsage, type UsageKind } from './mcp';

const url = typeof __HOSTED_MCP_URL__ === 'string' ? __HOSTED_MCP_URL__ : '';

/** Bind the count to the account initiating the action, even when the action completes later. */
export async function usageReporter(): Promise<((kind: UsageKind) => void) | undefined> {
  if (!url) return;
  const token = await hostedTokenProvider().catch(() => undefined);
  if (!token) return;
  return (kind) => {
    void recordHostedUsage({ url, token }, kind).catch(() => {});
  };
}
