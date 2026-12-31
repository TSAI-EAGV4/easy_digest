import type { ModelKeyRequest, ModelKeyStatus } from '../shared/modelKeys';
import { isClaude, isKnownModel, type Result } from '../shared/types';
import { callStructured, fail, missingKey } from './llm/harness';
import { modelKeyPresence, removeModelKey, saveModelKey } from './modelKeyVault';
import { apiKeyFor, getSettings } from './settings';

export async function handleModelKey(request: ModelKeyRequest): Promise<Result<ModelKeyStatus>> {
  const settings = await getSettings();
  if (request.type !== 'modelKeyStatus') {
    if (!isKnownModel(request.model)) return fail('bad_model', 'Choose an available model in Settings.');
    const provider = isClaude(request.model) ? 'anthropic' : 'openai';

    if (request.type === 'modelKeySave') {
      const key = request.key.trim();
      if (!key) return missingKey(request.model);
      await saveModelKey(provider, key);
    } else if (request.type === 'modelKeyRemove') {
      await removeModelKey(provider);
    } else {
      const key = request.key?.trim() || (await apiKeyFor(settings, request.model));
      if (!key) return missingKey(request.model);
      const result = await callStructured<{ ok: boolean }>({
        apiKey: key,
        model: request.model,
        effort: 'medium',
        system: 'You are checking whether the EasyDigest model connection works.',
        user: 'Return a JSON object with the field ok set to true.',
        schemaName: 'easydigest_connection_check',
        schema: {
          type: 'object',
          properties: { ok: { type: 'boolean' } },
          required: ['ok'],
          additionalProperties: false,
        },
        check: (value) => value.ok ? [] : ['Expected ok to be true.'],
        timeoutMs: 20_000,
      });
      if (!result.ok) {
        return result.error.code === 'unknown'
          ? fail('unknown', 'The model provider rejected this connection test. Check the model and API key.')
          : result;
      }
    }
  }
  return { ok: true, data: await modelKeyPresence() };
}
