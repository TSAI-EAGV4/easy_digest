import type { NoServer, ResearchClient } from './mcp';
import type { ToolOutput } from './tools';

/** One agent run shares already-read source text with local quote verification. */
export function cachedResearch(client: ResearchClient | NoServer) {
  if ('problem' in client) return { client, readSource: undefined };
  const reads = new Map<string, Promise<ToolOutput>>();
  const readSource = (url: string) => {
    const address = URL.canParse(url) ? new URL(url) : null;
    if (address) address.hash = '';
    const key = address?.href ?? url;
    const existing = reads.get(key);
    if (existing) return existing;
    const read = client.call('read_url', { url: key }).then((result) => {
      if (!result.ok) reads.delete(key);
      return result;
    });
    reads.set(key, read);
    return read;
  };
  return {
    readSource,
    client: {
      tools: client.tools,
      call(name: string, args: unknown) {
        const url = args && typeof args === 'object' && 'url' in args ? args.url : undefined;
        return name === 'read_url' && typeof url === 'string' ? readSource(url) : client.call(name, args);
      },
    },
  };
}
