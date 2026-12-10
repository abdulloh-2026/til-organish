import { api } from './api.js';

export const authService = {
  google: (credential) => api.post('/auth/google', { credential }).then((r) => r.data.user),
  me: () => api.get('/auth/me').then((r) => r.data.user),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  updateSettings: (settings) => api.put('/auth/settings', settings).then((r) => r.data.user),
};
