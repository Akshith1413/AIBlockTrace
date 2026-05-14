const baseUrl = import.meta.env.VITE_API_URL || '';

export function apiClient(token = '') {
  const request = async (method, path, body, headers = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers
      },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
    });

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json() : await response.text();

    if (!response.ok) {
      const message = payload?.error?.message || response.statusText;
      const details = payload?.error?.details ? ` ${JSON.stringify(payload.error.details)}` : '';
      throw new Error(`${message}${details}`);
    }

    return payload;
  };

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    postForm: (path, formData) => request('POST', path, formData)
  };
}
