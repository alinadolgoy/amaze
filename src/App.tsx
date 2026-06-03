import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import LiftApp from './pages/LiftApp';
import Pomodoro from './pages/Pomodoro';
import Planner from './pages/Planner';
import Singularity from './pages/Singularity';
import Login from './pages/Login';
import { useAuth } from './hooks/useAuth';
import './App.css';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const { isAuthenticated, isLoading, logout, checkSession } = useAuth();

  // Check active session on startup
  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Theme Persistence
  useEffect(() => {
    const savedTheme = localStorage.getItem('lift-theme');
    if (savedTheme === 'light') {
      setTheme('light');
      document.documentElement.classList.add('light-theme');
    } else {
      setTheme('dark');
      document.documentElement.classList.remove('light-theme');
    }
  }, []);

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
            path="/" 
            element={
              isAuthenticated ? (
                <Home theme={theme} toggleTheme={toggleTheme} onLogout={logout} />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/lift" 
            element={
              isAuthenticated ? (
                <LiftApp theme={theme} toggleTheme={toggleTheme} />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/pomodoro" 
            element={
              isAuthenticated ? (
                <Pomodoro theme={theme} toggleTheme={toggleTheme} />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/planner" 
            element={
              isAuthenticated ? (
                <Planner theme={theme} toggleTheme={toggleTheme} />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/singularity" 
            element={
              isAuthenticated ? (
                <Singularity theme={theme} toggleTheme={toggleTheme} />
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

