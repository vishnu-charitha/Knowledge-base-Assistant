import type { DocumentDetail, DocumentItem } from '../types/document';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string };
    if (data.message) return data.message;
  } catch {
    // Ignore JSON parse errors
  }
  return fallback;
}

export interface DocumentQueryParams {
  search?: string;
  fileType?: string;
}

export async function fetchDocuments(
  token: string,
  params: DocumentQueryParams = {}
): Promise<DocumentItem[]> {
  const query = new URLSearchParams();
  if (params.search && params.search.trim()) query.set('search', params.search.trim());
  if (params.fileType) query.set('fileType', params.fileType);

  const qs = query.toString();
  const url = `${API_BASE_URL}/api/documents${qs ? `?${qs}` : ''}`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Failed to load documents'));
  }
  const data = (await response.json()) as { documents: DocumentItem[] };
  return data.documents;
}

export async function uploadDocumentFile(token: string, file: File): Promise<void> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Failed to upload document'));
  }
}

export async function fetchDocumentPreview(token: string, id: string): Promise<DocumentDetail> {
  const response = await fetch(`${API_BASE_URL}/api/documents/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Failed to load document preview'));
  }
  const data = (await response.json()) as { document: DocumentDetail };
  return data.document;
}

export async function deleteDocumentById(token: string, id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/documents/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Failed to delete document'));
  }
}
