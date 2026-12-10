import { api } from './api.js';

export const aiService = {
  status: () => api.get('/ai/status').then((r) => r.data),
  history: (language) => api.get('/ai/chat/history', { params: { language } }).then((r) => r.data.messages),
  clearHistory: (language) => api.delete('/ai/chat/history', { params: { language } }).then((r) => r.data),
  chat: (payload) => api.post('/ai/chat', payload).then((r) => r.data),
  /** Rasm bilan: multipart/form-data */
  image: ({ file, language, message, mode, useMyVocabulary }) => {
    const fd = new FormData();
    fd.append('image', file);
    fd.append('language', language);
    fd.append('message', message || '');
    fd.append('mode', mode || 'general');
    fd.append('useMyVocabulary', String(Boolean(useMyVocabulary)));
    return api.post('/ai/image', fd).then((r) => r.data);
  },
  vocabulary: (payload) => api.post('/ai/vocabulary', payload).then((r) => r.data),
  homework: (payload) => api.post('/ai/homework', payload).then((r) => r.data),
  explain: (payload) => api.post('/ai/explain', payload).then((r) => r.data),
  translate: (payload) => api.post('/ai/translate', payload).then((r) => r.data),
};
