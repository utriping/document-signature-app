import axios from 'axios';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use(config => { const token = localStorage.getItem('sf_token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
api.interceptors.response.use(r => r, error => { if (error.response?.status === 401) { localStorage.removeItem('sf_token'); localStorage.removeItem('sf_user'); } return Promise.reject(error); });
export const getError = (e: any) => e?.response?.data?.message || e?.message || 'Something went wrong';
