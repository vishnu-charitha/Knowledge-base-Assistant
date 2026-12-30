import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchDashboardData } from '../services/dashboardService';
import type { DashboardData } from '../types/dashboard';

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DashboardPage() {
  const { token, logout } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchDashboardData(token);
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load dashboard.';
      if (message.toLowerCase().includes('token') || message.toLowerCase().includes('unauthorized')) {
        logout();
        return;
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-7 w-40 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-6">
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="mt-4 px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats ?? { totalDocuments: 0, totalQuestions: 0 };
  const recentDocuments = data?.recentDocuments ?? [];
  const recentConversations = data?.recentConversations ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Overview of your uploaded documents and AI Q&amp;A activity.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-600">Total Documents Uploaded</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.totalDocuments}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-600">Total Questions Asked</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.totalQuestions}</p>
        </div>
      </div>

      {/* Recent Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Documents */}
        <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Recent Document Uploads</h2>
          </div>

          {recentDocuments.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No documents uploaded yet. Go to Documents to upload your first file.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {recentDocuments.map((doc) => (
                <li key={doc.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {doc.originalName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{formatDate(doc.createdAt)}</p>
                  </div>
                  <span className="shrink-0 px-2.5 py-1 rounded-md text-xs font-medium uppercase bg-slate-100 text-slate-700">
                    {doc.fileType}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Conversations */}
        <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Recent Conversations</h2>
          </div>

          {recentConversations.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No questions asked yet. Start an AI Chat session to ask about your documents.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {recentConversations.map((conv) => (
                <li key={conv.id} className="px-6 py-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-indigo-600 truncate">
                      {conv.documentName}
                    </span>
                    <span className="text-xs text-slate-500 shrink-0">
                      {formatDate(conv.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 line-clamp-1">
                    {conv.question}
                  </p>
                  <p className="text-sm text-slate-600 line-clamp-2">{conv.response}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
