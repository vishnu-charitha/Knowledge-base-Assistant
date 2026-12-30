import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardPlaceholder } from './pages/DashboardPlaceholder';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

function AppContent() {
  const { isAuthenticated } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  if (isAuthenticated) {
    return <DashboardPlaceholder />;
  }

  return authView === 'login' ? (
    <LoginPage onSwitchToRegister={() => setAuthView('register')} />
  ) : (
    <RegisterPage onSwitchToLogin={() => setAuthView('login')} />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
