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

// Every failure is thrown with a message that can be shown as it is
const onError = (error: any): never => {
  const data = error?.response?.data;
  const message = data?.error ?? data?.message
    ?? (error?.response ? 'Something went wrong. Please try again.' : 'Could not reach the server. Check your connection and try again.');
  throw new Error(message);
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
