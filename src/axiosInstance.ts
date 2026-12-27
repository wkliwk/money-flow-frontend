import axios from 'axios';
import { getToken, clearSession, setAuthNotice } from './services/auth';
import { navigateToLogin } from './services/navigation';
import { isCredentialCheckFailure } from './utils/authErrors';

const baseURL = process.env.VITE_API_URL || 'http://localhost:3001';

const axiosInstance = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/google', '/auth/apple'];
let redirecting = false;

axiosInstance.interceptors.response.use(
  (res) => res,
  (err) => {
    const url: string = err.config?.url ?? '';
    const isPublicAuthCall = PUBLIC_AUTH_PATHS.some((p) => url.includes(p));
    // Re-auth prompts (recent login / wrong password) are handled by their own flows.
    if (err.response?.status === 401 && !isPublicAuthCall && !isCredentialCheckFailure(err)) {
      clearSession();
      if (!redirecting && window.location.pathname !== '/login') {
        redirecting = true;
        setAuthNotice('session_expired');
        navigateToLogin();
      }
    }
    return Promise.reject(err);
  }
);

export default axiosInstance;
