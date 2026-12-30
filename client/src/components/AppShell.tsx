import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';

export type NavSection = 'dashboard' | 'documents' | 'chat' | 'history';

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'documents', label: 'Documents' },
  { id: 'chat', label: 'AI Chat' },
  { id: 'history', label: 'History' },
];

export function AppShell({ activeSection, onSelectSection, children }: AppShellProps) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="text-base font-semibold text-slate-900 tracking-tight">
            Knowledge Base AI
          </span>
        </div>

        <nav className="flex md:flex-col gap-1 p-3 overflow-x-auto md:overflow-visible flex-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`px-3.5 py-2.5 rounded-lg text-sm font-medium text-left whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:block p-4 border-t border-slate-200">
          <p className="text-xs font-medium text-slate-900 truncate">{user?.name}</p>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full px-3 py-2 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            Log out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between">
          <span className="text-sm text-slate-600 truncate">{user?.email}</span>
          <button
            type="button"
            onClick={logout}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
          >
            Log out
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
