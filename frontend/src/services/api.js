import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 45000,
});

export function extractErrorMessage(err) {
  if (err?.response?.data?.detail) {
    const detail = err.response.data.detail;
    return typeof detail === 'string' ? detail : JSON.stringify(detail);
  }
  return err?.message || 'An unexpected error occurred while contacting the server.';
}

export const datasetApi = {
  health: () => api.get('/api/health').then((r) => r.data),
  samples: () => api.get('/api/dataset/samples').then((r) => r.data),
  list: () => api.get('/api/dataset/list').then((r) => r.data),
  loadSample: (name) => api.post('/api/dataset/sample', { name }).then((r) => r.data),
  preview: (datasetId, rows = 12) =>
    api.get('/api/dataset/preview', { params: { dataset_id: datasetId, rows } }).then((r) => r.data),
  upload: (file) => {
    const form = new FormData();
    form.append('file', file);
    return api
      .post('/api/dataset/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  updateSelection: (payload) => api.post('/api/dataset/select', payload).then((r) => r.data),
  clean: (payload) => api.post('/api/dataset/clean', payload).then((r) => r.data),
};

export const transformApi = {
  apply: (payload) => api.post('/api/transformation/apply', payload).then((r) => r.data),
  linear: (payload) => api.post('/api/transformation/linear', payload).then((r) => r.data),
};

export const analysisApi = {
  rank: (payload = {}) => api.post('/api/analysis/rank', payload).then((r) => r.data),
  nullSpace: (payload = {}) => api.post('/api/analysis/null-space', payload).then((r) => r.data),
  range: (payload = {}) => api.post('/api/analysis/range', payload).then((r) => r.data),
  pca: (payload = {}) => api.post('/api/analysis/pca', payload).then((r) => r.data),
  correlation: (payload = {}) => api.post('/api/analysis/correlation', payload).then((r) => r.data),
  insights: (payload = {}) => api.post('/api/analysis/insights', payload).then((r) => r.data),
};

export const reportApi = {
  exportFile: async (payload) => {
    const res = await api.post('/api/reports/export', payload, { responseType: 'blob' });
    const disposition = res.headers['content-disposition'] || '';
    const match = disposition.match(/filename="?([^"]+)"?/);
    const filename = match ? match[1] : `analysis_report.${payload.format}`;
    return { blob: res.data, filename };
  },
};
