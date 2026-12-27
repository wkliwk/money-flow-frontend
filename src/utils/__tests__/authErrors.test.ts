import { socialSignInErrorMessage, isRecentLoginRequired, isCredentialCheckFailure } from '../authErrors';

const apiError = (status: number, error?: string) => ({ response: { status, data: error ? { error } : {} } });

describe('socialSignInErrorMessage', () => {
  it('maps 403 to an unverified-email message naming the provider', () => {
    expect(socialSignInErrorMessage(apiError(403, 'x'), 'Google')).toBe(
      'Your Google email is not verified. Verify it with Google and try again.'
    );
    expect(socialSignInErrorMessage(apiError(403), 'Apple')).toContain('Your Apple email is not verified');
  });

  it('maps 409 to a sign-in-with-password message', () => {
    expect(socialSignInErrorMessage(apiError(409), 'Google')).toBe(
      'An account with this email already exists. Sign in with your password first.'
    );
  });

  it('falls back to the server message, then a generic one', () => {
    expect(socialSignInErrorMessage(apiError(500, 'boom'), 'Google')).toBe('boom');
    expect(socialSignInErrorMessage(new Error('net'), 'Apple')).toBe('Apple sign-in failed. Please try again.');
  });
});

describe('re-auth error detection', () => {
  it('detects recent login required only on 401', () => {
    expect(isRecentLoginRequired(apiError(401, 'recent login required'))).toBe(true);
    expect(isRecentLoginRequired(apiError(400, 'recent login required'))).toBe(false);
    expect(isRecentLoginRequired(apiError(401, 'Invalid or expired token'))).toBe(false);
  });

  it('treats incorrect password as a credential check, not a dead session', () => {
    expect(isCredentialCheckFailure(apiError(401, 'Incorrect password'))).toBe(true);
    expect(isCredentialCheckFailure(apiError(401, 'Invalid or expired token'))).toBe(false);
  });
});
