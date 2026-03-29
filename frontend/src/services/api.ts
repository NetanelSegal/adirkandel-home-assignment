import { ApiClientError } from './apiClientError';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

type ApiErrorBody = {
  error?: string;
  message?: string;
  details?: unknown;
};

function getAuthJsonHeaders(): Record<string, string> {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseResponse<T>(response: Response): Promise<T | null> {
  if (response.status === 204) {
    return null;
  }

  if (!response.ok) {
    const raw = await response.json().catch(() => null);
    let message = `HTTP ${response.status}`;
    let details: unknown;
    if (raw !== null && typeof raw === 'object') {
      const b = raw as ApiErrorBody;
      if (typeof b.error === 'string' && b.error.length > 0) {
        message = b.error;
      } else if (typeof b.message === 'string' && b.message.length > 0) {
        message = b.message;
      }
      if ('details' in b) {
        details = b.details;
      }
    }
    throw new ApiClientError({ status: response.status, message, details });
  }

  return response.json() as Promise<T>;
}

async function apiRequest<T>(
  endpoint: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T | null> {
  const { method = 'GET', body } = options;
  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: getAuthJsonHeaders(),
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return parseResponse<T>(response);
}

function rethrowOrNetworkError(error: unknown): never {
  if (error instanceof Error) {
    throw error;
  }
  throw new Error('Network error occurred');
}

export const api = {
  async get<T = unknown>(endpoint: string): Promise<T> {
    try {
      const result = await apiRequest<T>(endpoint, { method: 'GET' });
      return result as T;
    } catch (error) {
      rethrowOrNetworkError(error);
    }
  },

  async post<T = unknown>(endpoint: string, data: unknown): Promise<T> {
    try {
      const result = await apiRequest<T>(endpoint, {
        method: 'POST',
        body: data,
      });
      return result as T;
    } catch (error) {
      rethrowOrNetworkError(error);
    }
  },

  async put<T = unknown>(endpoint: string, data: unknown): Promise<T> {
    try {
      const result = await apiRequest<T>(endpoint, {
        method: 'PUT',
        body: data,
      });
      return result as T;
    } catch (error) {
      rethrowOrNetworkError(error);
    }
  },

  async delete<T = unknown>(endpoint: string): Promise<T | null> {
    try {
      return apiRequest<T>(endpoint, { method: 'DELETE' });
    } catch (error) {
      rethrowOrNetworkError(error);
    }
  },
};
