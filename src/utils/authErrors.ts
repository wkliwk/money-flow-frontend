export type SocialProvider = 'Google' | 'Apple';

interface ApiErrorLike {
  response?: { status?: number; data?: { error?: string } };
}

export const getErrorStatus = (err: unknown): number | undefined =>
  (err as ApiErrorLike | null)?.response?.status;

export const getErrorMessage = (err: unknown): string | undefined =>
  (err as ApiErrorLike | null)?.response?.data?.error;

export const socialSignInErrorMessage = (err: unknown, provider: SocialProvider): string => {
  const status = getErrorStatus(err);
  if (status === 403) {
    return `Your ${provider} email is not verified. Verify it with ${provider} and try again.`;
  }
  if (status === 409) {
    return 'An account with this email already exists. Sign in with your password first.';
  }
  return getErrorMessage(err) || `${provider} sign-in failed. Please try again.`;
};

export const isRecentLoginRequired = (err: unknown): boolean =>
  getErrorStatus(err) === 401 && getErrorMessage(err) === 'recent login required';

// 401s that mean "this request needs different credentials", not "the session is dead".
export const isCredentialCheckFailure = (err: unknown): boolean =>
  isRecentLoginRequired(err) ||
  (getErrorStatus(err) === 401 && getErrorMessage(err) === 'Incorrect password');
