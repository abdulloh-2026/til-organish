import { api } from './api.js';

export const vocabularyService = {
  list: (params) => api.get('/vocabulary', { params }).then((r) => r.data),
  create: (data) => api.post('/vocabulary', data).then((r) => r.data.item),
  bulkCreate: (language, words) => api.post('/vocabulary/bulk', { language, words }).then((r) => r.data),
  update: (id, data) => api.put(`/vocabulary/${id}`, data).then((r) => r.data.item),
  remove: (id) => api.delete(`/vocabulary/${id}`).then((r) => r.data),
  flashcards: (params) => api.get('/vocabulary/flashcards', { params }).then((r) => r.data),
  review: (id, known) => api.post(`/vocabulary/${id}/review`, { known }).then((r) => r.data),
};
