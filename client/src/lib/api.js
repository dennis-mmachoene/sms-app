import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 30000,
});

let accessToken = null;
let refreshPromise = null;
const subscribers = [];

export function setAccessToken(token) {
  accessToken = token || null;
  if (token) {
    localStorage.setItem('lesedi_access_token', token);
  } else {
    localStorage.removeItem('lesedi_access_token');
  }
}

export function getAccessToken() {
  if (!accessToken) accessToken = localStorage.getItem('lesedi_access_token');
  return accessToken;
}

function onAccessTokenRefreshed(newToken) {
  while (subscribers.length) {
    const cb = subscribers.shift();
    cb(newToken);
  }
}

function subscribeRefresh(cb) {
  subscribers.push(cb);
}

api.interceptors.request.use((cfg) => {
  const t = getAccessToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    // Don't try to refresh on the refresh endpoint itself
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      original._retry = true;

      if (!refreshPromise) {
        refreshPromise = api
          .post('/auth/refresh')
          .then((r) => {
            const newToken = r.data?.data?.accessToken;
            if (newToken) {
              setAccessToken(newToken);
              onAccessTokenRefreshed(newToken);
            }
            return newToken;
          })
          .catch((e) => {
            setAccessToken(null);
            onAccessTokenRefreshed(null);
            // Hard redirect to login if we can't refresh
            if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth')) {
              window.location.href = '/auth/login';
            }
            throw e;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      return new Promise((resolve, reject) => {
        subscribeRefresh((newToken) => {
          if (newToken) {
            original.headers.Authorization = `Bearer ${newToken}`;
            resolve(api(original));
          } else {
            reject(error);
          }
        });
        // Trigger the in-flight refresh
        refreshPromise?.catch(() => {});
      });
    }

    return Promise.reject(error);
  }
);

export default api;
