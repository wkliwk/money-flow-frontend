import { navigateToLogin } from '../services/navigation';
import { getToken, clearToken, setToken, isAuthenticated } from '../services/auth';

let requestFn: (config: any) => any;
let responseSuccessFn: (res: any) => any;
let responseErrorFn: (err: any) => any;

jest.mock('axios', () => {
  const instance = {
    interceptors: {
      request: {
        use: jest.fn((fn: any) => {
          requestFn = fn;
        }),
      },
      response: {
        use: jest.fn((success: any, error: any) => {
          responseSuccessFn = success;
          responseErrorFn = error;
        }),
      },
    },
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  };
  return {
    __esModule: true,
    default: { create: jest.fn(() => instance) },
  };
});

// Force axiosInstance module to load after mock is in place
require('../axiosInstance');

jest.mock('../services/navigation', () => ({ navigateToLogin: jest.fn() }));

describe('auth service', () => {
  const KEY = 'mf_token';

  beforeEach(() => localStorage.clear());

  it('getToken returns null when no token stored', () => {
    expect(getToken()).toBeNull();
  });

  it('setToken stores a token', () => {
    setToken('abc123');
    expect(localStorage.getItem(KEY)).toBe('abc123');
  });

  it('getToken returns stored token', () => {
    localStorage.setItem(KEY, 'test-token');
    expect(getToken()).toBe('test-token');
  });

  it('clearToken removes the token', () => {
    localStorage.setItem(KEY, 'test-token');
    clearToken();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('isAuthenticated returns false when no token', () => {
    expect(isAuthenticated()).toBe(false);
  });

  it('isAuthenticated returns true when token exists', () => {
    localStorage.setItem(KEY, 'test-token');
    expect(isAuthenticated()).toBe(true);
  });
});

describe('axiosInstance interceptors', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    (navigateToLogin as jest.Mock).mockClear();
  });

  it('does not treat login/oauth 401s as an expired session', async () => {
    localStorage.setItem('mf_token', 'token');
    for (const url of ['/auth/login', '/auth/register', '/auth/google', '/auth/apple']) {
      const err = { config: { url }, response: { status: 401 } };
      await expect(responseErrorFn(err)).rejects.toEqual(err);
    }
    expect(localStorage.getItem('mf_token')).toBe('token');
    expect(navigateToLogin).not.toHaveBeenCalled();
  });

  it('does not log out on recent-login-required or incorrect-password 401s', async () => {
    localStorage.setItem('mf_token', 'token');
    for (const error of ['recent login required', 'Incorrect password']) {
      const err = { config: { url: '/auth/account' }, response: { status: 401, data: { error } } };
      await expect(responseErrorFn(err)).rejects.toEqual(err);
    }
    expect(localStorage.getItem('mf_token')).toBe('token');
    expect(navigateToLogin).not.toHaveBeenCalled();
  });


  it('request interceptor attaches Bearer token when present', () => {
    localStorage.setItem('mf_token', 'my-jwt');
    const config = { headers: {} as Record<string, string> };
    const result = requestFn(config);
    expect(result.headers.Authorization).toBe('Bearer my-jwt');
  });

  it('request interceptor skips token when absent', () => {
    const config = { headers: {} as Record<string, string> };
    const result = requestFn(config);
    expect(result.headers.Authorization).toBeUndefined();
  });

  it('response interceptor passes through successful responses', () => {
    const res = { data: 'ok', status: 200, config: { url: '/test' } };
    expect(responseSuccessFn(res)).toBe(res);
  });

  it('401 clears session data and navigates to login once for concurrent 401s', async () => {
    localStorage.setItem('mf_token', 'token');
    localStorage.setItem('mf_budgets', '[]');
    localStorage.setItem('mf_theme', 'dark');
    const err = { config: { url: '/expenses' }, response: { status: 401 } };
    await expect(responseErrorFn(err)).rejects.toEqual(err);
    await expect(responseErrorFn(err)).rejects.toEqual(err);
    await expect(responseErrorFn(err)).rejects.toEqual(err);
    expect(localStorage.getItem('mf_token')).toBeNull();
    expect(localStorage.getItem('mf_budgets')).toBeNull();
    expect(localStorage.getItem('mf_theme')).toBe('dark');
    expect(navigateToLogin).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('mf_auth_notice')).toBe('session_expired');
  });

  it('response interceptor rejects non-401 errors without clearing token', async () => {
    localStorage.setItem('mf_token', 'token');
    const err = { response: { status: 500 } };
    await expect(responseErrorFn(err)).rejects.toEqual(err);
    expect(localStorage.getItem('mf_token')).toBe('token');
  });
});
