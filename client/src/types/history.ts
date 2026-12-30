export interface HistoryItem {
  id: string;
  documentId: string | null;
  documentName: string;
  question: string;
  response: string;
  createdAt: string;
}

export interface HistoryPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface HistoryResponse {
  history: HistoryItem[];
  pagination: HistoryPagination;
}
