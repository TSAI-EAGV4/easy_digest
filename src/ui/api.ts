// The data source behind the overlay. The real implementation messages the
// background worker; the preview implementation serves the sample digest.

import type {
  DeepLevel,
  DeepResult,
  Digest,
  DigestResponse,
  PageInput,
  Result,
} from '../shared/types';
import { send } from '../shared/messages';
import { SAMPLE_DEEP, SAMPLE_DIGEST } from '../shared/sample';

export interface Api {
  digest(page: PageInput, force: boolean): Promise<Result<DigestResponse>>;
  deepen(page: PageInput, digest: Digest, level: DeepLevel, ids: string[]): Promise<Result<DeepResult>>;
}

function lostConnection<T>(e: unknown): Result<T> {
  const msg = String((e as Error)?.message ?? e);
  return {
    ok: false,
    error: {
      code: 'unknown',
      message: /context invalidated|Receiving end/i.test(msg)
        ? 'EasyDigest was updated or reloaded. Refresh this page and try again.'
        : msg,
    },
  };
}

export const backgroundApi: Api = {
  async digest(page, force) {
    try {
      return await send({ type: 'digest', page, force });
    } catch (e) {
      return lostConnection(e);
    }
  },
  async deepen(page, digest, level, ids) {
    try {
      return await send({ type: 'deepen', page, digest, level, ids });
    } catch (e) {
      return lostConnection(e);
    }
  },
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Offline preview: sample digest, fake latency, generated deep levels. */
export const sampleApi: Api = {
  async digest() {
    await wait(900);
    return { ok: true, data: { digest: SAMPLE_DIGEST, deep: SAMPLE_DEEP, cached: false, model: 'sample data' } };
  },
  async deepen(_page, digest, level, ids) {
    await wait(700);
    return {
      ok: true,
      data: {
        level,
        points: ids.map((id) => {
          const p = digest.points.find((x) => x.id === id)!;
          const n = level === 2 ? 3 : 5;
          return {
            id,
            blocks: Array.from({ length: n }, (_, i) => ({
              heading: `${p.heading} — part ${i + 1}`,
              text: p.detail,
            })),
            figures: level === 3 ? ['Sample figure from the page.'] : [],
            quotes: [p.source_quote],
          };
        }),
      },
    };
  },
};
