import React, { createContext, useContext, useState, useCallback } from 'react';
import { loginApi, logoutApi, checkSessionApi } from '../utils/api';
import type { User } from '../types/api';

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  checkSession: () => Promise<boolean>;
  setError: (error: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Check session on load
  const checkSession = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await checkSessionApi();
      if (data.authenticated && data.user) {
        setIsAuthenticated(true);
        setUser(data.user);
        localStorage.setItem('amaze-authenticated', 'true');
        localStorage.setItem('amaze-user-email', data.user.email);
        return true;
      } else {
        setIsAuthenticated(false);
        setUser(null);
        localStorage.removeItem('amaze-authenticated');
        localStorage.removeItem('amaze-user-email');
        return false;
      }
    } catch (e: unknown) {
      console.error('Session check failed, using local cache fallback', e);
      const cacheAuth = localStorage.getItem('amaze-authenticated') === 'true';
      const cacheEmail = localStorage.getItem('amaze-user-email') || '';
      
      setIsAuthenticated(cacheAuth);
      if (cacheAuth && cacheEmail) {
        setUser({ id: 'cached-id', email: cacheEmail });
      }
      return cacheAuth;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Perform login
  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loginApi(email, password);
      setIsAuthenticated(true);
      setUser(data.user);
      localStorage.setItem('amaze-authenticated', 'true');
      localStorage.setItem('amaze-user-email', data.user.email);
      return true;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Login failed.';
      setError(msg);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Perform logout
  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await logoutApi();
    } catch (e) {
      console.error('API logout request failed, clearing local session', e);
    } finally {
      setIsAuthenticated(false);
      setUser(null);
      localStorage.removeItem('amaze-authenticated');
      localStorage.removeItem('amaze-user-email');
      setIsLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{
      isAuthenticated,
      user,
      isLoading,
      error,
      login,
      logout,
      checkSession,
      setError
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
