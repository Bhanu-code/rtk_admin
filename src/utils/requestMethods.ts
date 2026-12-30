import axios from 'axios';
import store from '../redux/store';
import { sessionExpired } from '../redux/userRedux';

const client = axios.create({ baseURL: import.meta.env.VITE_PROXY_URL });

/** Authorization header for the logged-in admin. Use it for plain fetch() calls to the API. */
export const getAuthHeader = (): Record<string, string> => {
  const token = store.getState().user.accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Token missing, expired or rejected: back to the login page
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && store.getState().user.userType) {
      store.dispatch(sessionExpired());
    }
    return Promise.reject(error);
  }
);

// Errors are returned, not thrown, because existing pages rely on that. The exception
// is a refused request (401/403), which must never look like a successful save.
const onError = (error: any) => {
  const status = error?.response?.status;
  if (status === 401 || status === 403) {
    throw new Error(error.response.data?.error ?? 'You are not allowed to do that');
  }
  return error;
};

export const publicRequest = ({ ...options }) => client(options).catch(onError);

export const userRequest = async ({ ...options }) => {
  // Sessions saved before the login fix have no token, so they need a fresh login
  if (!store.getState().user.accessToken) {
    if (store.getState().user.userType) store.dispatch(sessionExpired());
    throw new Error('Please log in again.');
  }
  return client({ ...options, headers: { ...options.headers, ...getAuthHeader() } }).catch(onError);
};
