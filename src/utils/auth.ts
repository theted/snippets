import type { AuthSessionResponse } from '../types';
import { post, request } from './api';

export const getAuthSession = () => request<AuthSessionResponse>('auth/session');

export const loginWithGoogleCredential = (credential: string) => post<AuthSessionResponse, { credential: string }>('auth/google', { credential });

export const logoutAuth = () => request<AuthSessionResponse>('auth/logout', { method: 'POST' });
