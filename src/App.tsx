import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import { useAuth } from './hooks/useAuth';
import { getPreferencesApi, updatePreferencesApi } from './utils/api';
import './App.css';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const { isAuthenticated, isLoading, logout, checkSession } = useAuth();

  // Check active session on startup
  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Load persisted theme from Supabase once authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    getPreferencesApi()
      .then(({ preferences }) => {
        if (!cancelled && (preferences.theme === 'light' || preferences.theme === 'dark')) {
          setTheme(preferences.theme);
        }
      })
      .catch((err) => {
        console.error('Failed to load theme preference:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Sync DOM with theme state
  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (isAuthenticated) {
      updatePreferencesApi({ theme: nextTheme }).catch((err) => {
        console.error('Failed to persist theme preference:', err);
      });
    }
  };

  return (
    <BrowserRouter>
      {isLoading ? (
        <div className="flex items-center justify-center min-h-screen bg-[var(--bg-primary)]">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[var(--color-primary)]"></div>
        </div>
      ) : (
        <Routes>
          <Route 
            path="/login" 
            element={
              isAuthenticated ? (
                <Navigate to="/" replace />
              ) : (
                <Login theme={theme} toggleTheme={toggleTheme} />
              )
            } 
          />
          <Route 
            path="/*" 
            element={
              isAuthenticated ? (
                <Home theme={theme} toggleTheme={toggleTheme} onLogout={logout} />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
        </Routes>
      )}
    </BrowserRouter>
  );
}

