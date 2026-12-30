import type { HistoryResponse } from '../types/history';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export interface HistoryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  documentId?: string;
}

export async function fetchHistory(
  token: string,
  params: HistoryQueryParams = {}
): Promise<HistoryResponse> {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.search && params.search.trim()) query.set('search', params.search.trim());
  if (params.documentId) query.set('documentId', params.documentId);

  const qs = query.toString();
  const url = `${API_BASE_URL}/api/history${qs ? `?${qs}` : ''}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new Error('Unable to connect to the server. Please check your connection.');
  }

  if (!response.ok) {
    let message = `Failed to load history (${response.status})`;
    try {
      const data = (await response.json()) as { message?: string };
      if (data.message) message = data.message;
    } catch {
      // Ignore JSON parse errors
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return (await response.json()) as HistoryResponse;
}
