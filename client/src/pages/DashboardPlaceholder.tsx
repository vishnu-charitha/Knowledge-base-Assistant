import { useAuth } from '../context/AuthContext';

export function DashboardPlaceholder() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <span className="text-base font-semibold text-slate-900">
            Knowledge Base Assistant
          </span>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600 hidden sm:inline">{user?.email}</span>
            <button
              type="button"
              onClick={logout}
              className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            You are signed in. The full dashboard, document management, and AI Q&amp;A workspace
            will be available here next.
          </p>
        </div>
      </main>
    </div>
  );
}
