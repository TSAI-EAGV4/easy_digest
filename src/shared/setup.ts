import type { HistoryTab, PageTheme } from './types';

export const SETUP_CHANNEL = 'easydigest-setup';
export type SetupMode = 'model' | 'sign-in' | 'settings' | 'feedback';

export interface SetupFrameInit {
  channel: typeof SETUP_CHANNEL;
  type: 'init';
  grant: string;
  mode: SetupMode;
  returnTo: HistoryTab;
  pageTheme: PageTheme;
}
