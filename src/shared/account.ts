export interface AccountStatus {
  configured: boolean;
  googleAvailable: boolean;
  user: { id: string; email: string | null; emailVerified: boolean } | null;
}

export type AccountRequest =
  | { type: 'accountStatus' }
  | { type: 'accountGoogle' }
  | { type: 'accountEmail'; mode: 'signIn' | 'create'; email: string; password: string }
  | { type: 'accountReset'; email: string }
  | { type: 'accountVerify' }
  | { type: 'accountSignOut' };

const accountActions = new Set<string>([
  'accountStatus',
  'accountGoogle',
  'accountEmail',
  'accountReset',
  'accountVerify',
  'accountSignOut',
]);

export function isAccountRequest(request: { type: string }): request is AccountRequest {
  return accountActions.has(request.type);
}
