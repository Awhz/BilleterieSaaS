const API_URL = 'http://127.0.0.1:5050/api';

interface RequestOptions extends RequestInit {
  body?: any;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const token = localStorage.getItem('gts_token');
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
    options.body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (netError) {
    throw new Error("Impossible de contacter le serveur. Assurez-vous que le serveur backend tourne (npm run dev:backend).");
  }

  if (response.status === 401) {
    localStorage.removeItem('gts_token');
    localStorage.removeItem('gts_user');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    throw new Error('Session expirée. Veuillez vous reconnecter.');
  }

  let data: any = {};
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch (e) {
      // Fallback
    }
  } else {
    try {
      const text = await response.text();
      if (text.includes('<!DOCTYPE html>') || text.includes('<!doctype html>') || text.includes('<html')) {
        data = { error: "Le serveur API n'a pas répondu. Assurez-vous que le serveur backend tourne (npm run dev:backend)." };
      } else {
        data = { error: text || `Erreur serveur (Status ${response.status})` };
      }
    } catch (e) {
      data = { error: `Erreur serveur (Status ${response.status})` };
    }
  }

  if (!response.ok) {
    throw new Error(data.error || `Erreur ${response.status}: Une erreur est survenue`);
  }

  return data as T;
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),
  post: <T>(endpoint: string, body: any) => request<T>(endpoint, { method: 'POST', body }),
  put: <T>(endpoint: string, body: any) => request<T>(endpoint, { method: 'PUT', body }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: 'DELETE' }),
};
