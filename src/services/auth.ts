const KEY = 'mf_token';

export const getToken = (): string | null => localStorage.getItem(KEY);
export const setToken = (token: string): void => localStorage.setItem(KEY, token);
export const clearToken = (): void => localStorage.removeItem(KEY);
export const isAuthenticated = (): boolean => !!getToken();

const NOTICE_KEY = 'mf_auth_notice';
// User-scoped cached data; theme and display preferences are intentionally kept.
const USER_DATA_KEYS = [
  'mf_budgets',
  'mf_currency_prefs',
  'mf_item_presets',
  'mf_onboarded',
  'mf_onboarding_complete',
  'mf_recurring',
  'mf_recurring_meta',
  'mf_savings_goals',
];

export type AuthNotice = 'session_expired';

export const AUTH_NOTICE_MESSAGES: Record<AuthNotice, string> = {
  session_expired: 'Your session has expired. Please sign in again.',
};

export const clearSession = (): void => {
  clearToken();
  USER_DATA_KEYS.forEach((k) => localStorage.removeItem(k));
};

export const setAuthNotice = (notice: AuthNotice): void => sessionStorage.setItem(NOTICE_KEY, notice);

export const peekAuthNotice = (): string | null => {
  const key = sessionStorage.getItem(NOTICE_KEY) as AuthNotice | null;
  return key ? AUTH_NOTICE_MESSAGES[key] ?? null : null;
};

export const clearAuthNotice = (): void => sessionStorage.removeItem(NOTICE_KEY);
