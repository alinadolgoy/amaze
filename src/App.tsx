import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import { useAuth } from './hooks/useAuth';
import './App.css';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return localStorage.getItem('lift-theme') === 'light' ? 'light' : 'dark';
  });
  const { isAuthenticated, isLoading, logout, checkSession } = useAuth();

  // Check active session on startup
  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Sync DOM with theme state
  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
  }, [theme]);

  const toggleTheme = () => {
    if (theme === 'dark') {
      setTheme('light');
      document.documentElement.classList.add('light-theme');
      localStorage.setItem('lift-theme', 'light');
    } else {
      setTheme('dark');
      document.documentElement.classList.remove('light-theme');
      localStorage.setItem('lift-theme', 'dark');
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

