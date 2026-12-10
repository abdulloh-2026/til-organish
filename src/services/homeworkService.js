import { api } from './api.js';

export const homeworkService = {
  list: (params) => api.get('/homework', { params }).then((r) => r.data.items),
  get: (id) => api.get(`/homework/${id}`).then((r) => r.data.homework),
  submit: (id, answers) => api.post(`/homework/${id}/submit`, { answers }).then((r) => r.data.homework),
  retry: (id, onlyWrong = false) => api.post(`/homework/${id}/retry`, { onlyWrong }).then((r) => r.data.homework),
  remove: (id) => api.delete(`/homework/${id}`).then((r) => r.data),
};
