import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true, // HttpOnly cookie'lar uchun
  timeout: 150_000, // AI javoblari uchun uzoqroq
  headers: { 'X-TZ-Offset': String(new Date().getTimezoneOffset()) },
});

let refreshing = null;

// 401 bo'lsa — bir marta token yangilab, so'rovni qaytaramiz
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { config, response } = error;
    const url = config?.url || '';
    const skip = url.includes('/auth/refresh') || url.includes('/auth/google') || url.includes('/auth/logout');
    if (response?.status === 401 && config && !config._retry && !skip) {
      config._retry = true;
      refreshing ??= api.post('/auth/refresh').finally(() => { refreshing = null; });
      try {
        await refreshing;
        return api(config);
      } catch (e) {
        window.dispatchEvent(new Event('auth:logout'));
        throw e;
      }
    }
    throw error;
  }
);

/** Foydalanuvchiga ko'rsatiladigan tushunarli xato matni */
export function getErrorMessage(err, fallback = 'Kutilmagan xato yuz berdi') {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ERR_NETWORK') return 'Serverga ulanib bo‘lmadi. Backend ishga tushganini va VITE_API_URL to‘g‘riligini tekshiring.';
  if (err?.code === 'ECONNABORTED') return 'Server javob berishga ulgurmadi. Qayta urinib ko‘ring.';
  return err?.message || fallback;
}
export const getErrorCode = (err) => err?.response?.data?.code;
