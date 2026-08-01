export interface CustomError extends Error {
  statusCode?: number;
  data?: unknown;
  hasServerMessage?: boolean;
}

function getBaseUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error('NEXT_PUBLIC_API_URL must be set');
  }
  return baseUrl;
}

export const customInstance = async <T>(
  url: string,
  config: RequestInit & { params?: Record<string, unknown> },
): Promise<T> => {
  const { params, ...rest } = config;
  const urlWithParams = new URL(url, getBaseUrl());

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        urlWithParams.searchParams.append(key, String(value));
      }
    });
  }

  const response = await fetch(urlWithParams.toString(), {
    ...rest,
    cache: 'no-store',
    credentials: 'include',
  });

  const body = [204, 205, 304].includes(response.status) ? null : await response.text();
  const data = (body ? JSON.parse(body) : {}) as unknown;

  if (!response.ok) {
    const hasServerMessage =
      data !== null &&
      typeof data === 'object' &&
      'message' in data &&
      typeof (data as { message?: unknown }).message === 'string';
    const message = hasServerMessage
      ? (data as { message: string }).message
      : 'Network response was not ok';

    const error = new Error(message) as CustomError;
    error.statusCode = response.status;
    error.data = data;
    error.hasServerMessage = hasServerMessage;
    throw error;
  }

  // Orval's generated hook types assume this { data, status, headers } shape.
  return { data, status: response.status, headers: response.headers } as T;
};
