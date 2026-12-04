import { apiRequest } from './http';

export const login = (credentials) => apiRequest('/auth/login', {
  method: 'POST',
  body: credentials,
});

export const getMe = (token) => apiRequest('/auth/me', { token });
export const updateCredentials = (token, body) => apiRequest('/auth/me/credentials', { method: 'PATCH', token, body });
