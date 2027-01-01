import type { ModelKeyRequest, ModelKeyStatus } from '../shared/modelKeys';
import { isClaude, isKnownModel, type Result } from '../shared/types';
import { callStructured, fail, missingKey } from './llm/harness';
import { modelKeyPresence, removeModelKey, saveModelKey, type ModelProvider } from './modelKeyVault';
import { apiKeyFor, getSettings } from './settings';

const keyChanges: Record<ModelProvider, Promise<unknown>> = {
  openai: Promise.resolve(),
  anthropic: Promise.resolve(),
};

async function testKey(model: string, key: string): Promise<Result<{ ok: boolean }>> {
  const result = await callStructured<{ ok: boolean }>({
    apiKey: key,
    model,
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
  // Unknown provider errors and malformed replies can contain request data.
  if (!result.ok && (result.error.code === 'unknown' || result.error.code === 'bad_json')) {
    return fail(result.error.code, 'The model provider could not complete the connection test. Check the model and API key.');
  }
  return result;
}

async function keyStatus(): Promise<Result<ModelKeyStatus>> {
  return { ok: true, data: await modelKeyPresence() };
}

export async function handleModelKey(request: ModelKeyRequest): Promise<Result<ModelKeyStatus>> {
  if (request.type === 'modelKeyStatus') {
    await getSettings();
    return keyStatus();
  }
  const { model } = request;
  if (!isKnownModel(model)) return fail('bad_model', 'Choose an available model in Settings.');
  const provider = isClaude(model) ? 'anthropic' : 'openai';

  if (request.type === 'modelKeyTest') {
    const settings = await getSettings();
    const key = (typeof request.key === 'string' && request.key.trim()) || await apiKeyFor(settings, model);
    if (!key) return missingKey(model);
    const result = await testKey(model, key);
    return result.ok ? keyStatus() : result;
  }

  // Serialize validation and writes for this provider so a slower test cannot undo a later removal.
  const change = keyChanges[provider].then(async () => {
    await getSettings(); // Finish migrating keys from earlier builds before changing the vault.
    if (request.type === 'modelKeySave') {
      const key = typeof request.key === 'string' ? request.key.trim() : '';
      if (!key) return missingKey(model);
      const result = await testKey(model, key);
      if (!result.ok) return result;
      await saveModelKey(provider, key);
    } else {
      await removeModelKey(provider);
    }
    return keyStatus();
  });
  keyChanges[provider] = change.catch(() => {});
  return change;
}
