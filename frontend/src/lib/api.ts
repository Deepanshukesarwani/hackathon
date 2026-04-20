import axios from 'axios';
import { SendMessagePayload, SendMessageResponse } from '../types';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  timeout: 120000,
});

export const chatApi = {
  createSession: () => api.post<{ sessionId: string }>('/chat/session'),

  sendMessage: (payload: SendMessagePayload) =>
    api.post<SendMessageResponse>('/chat/message', payload),

  getHistory: (sessionId: string) =>
    api.get(`/chat/history/${sessionId}`),

  getSessions: () =>
    api.get('/chat/sessions'),

  health: () =>
    api.get('/health'),
};
