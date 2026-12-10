import { api } from './api.js';

export const progressService = {
  get: (params) => api.get('/progress', { params }).then((r) => r.data),
};
