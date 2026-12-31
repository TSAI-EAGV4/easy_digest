export interface ModelKeyStatus {
  openai: boolean;
  anthropic: boolean;
}

export type ModelKeyRequest =
  | { type: 'modelKeyStatus' }
  | { type: 'modelKeyTest'; model: string; key?: string }
  | { type: 'modelKeySave'; model: string; key: string }
  | { type: 'modelKeyRemove'; model: string };

export function isModelKeyRequest(request: { type: string }): request is ModelKeyRequest {
  return ['modelKeyStatus', 'modelKeyTest', 'modelKeySave', 'modelKeyRemove'].includes(request.type);
}
