import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchDocuments } from '../services/documentService';
import { fetchHistory } from '../services/historyService';
import type { DocumentItem } from '../types/document';
import type { HistoryItem, HistoryPagination } from '../types/history';

const PAGE_LIMIT = 10;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HistoryPage() {
  const { token, logout } = useAuth();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [pagination, setPagination] = useState<HistoryPagination>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [selectedDocId, setSelectedDocId] = useState('');
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetchDocuments(token)
      .then(setDocuments)
      .catch(() => {
        // Document filter list is optional; history still works without it
      });
  }, [token]);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchHistory(token, {
        page,
        limit: PAGE_LIMIT,
        search: appliedSearch,
        documentId: selectedDocId || undefined,
      });
      setHistory(data.history);
      setPagination(data.pagination);
    } catch (err) {
      const apiErr = err as Error & { status?: number };
      if (apiErr.status === 401) {
        logout();
        return;
      }
      setError(apiErr.message || 'Failed to load conversation history.');
    } finally {
      setIsLoading(false);
    }
  }, [token, page, appliedSearch, selectedDocId, logout]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleDocFilterChange = (docId: string) => {
    setPage(1);
    setSelectedDocId(docId);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setSelectedDocId('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Conversation History</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search and review your past questions and AI answers.
        </p>
      </div>

      {/* Filters */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search questions or answers..."
            className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />

          <select
            value={selectedDocId}
            onChange={(e) => handleDocFilterChange(e.target.value)}
            aria-label="Filter by document"
            className="md:w-64 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            <option value="">All Documents</option>
            {documents.map((doc) => (
              <option key={doc._id} value={doc._id}>
                {doc.originalName}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            Search
          </button>

          {(appliedSearch || selectedDocId) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
        </form>
      </section>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* History List */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Saved Conversations</h2>
          <span className="text-xs text-slate-500">{pagination.total} total</span>
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading conversation history...</div>
        ) : history.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No conversations found. Ask a question in AI Chat to see it here.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {history.map((item) => (
              <li key={item.id} className="p-6 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-indigo-600">{item.documentName}</span>
                  <span className="text-xs text-slate-500">{formatDate(item.createdAt)}</span>
                </div>
                <p className="text-sm font-medium text-slate-900">{item.question}</p>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{item.response}</p>
              </li>
            ))}
          </ul>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Previous
            </button>
            <span className="text-xs text-slate-600">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= pagination.totalPages || isLoading}
              onClick={() => setPage((p) => p + 1)}
              className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
