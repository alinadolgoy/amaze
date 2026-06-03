import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';

interface LoginProps {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

export default function Login({ theme, toggleTheme }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, isLoading, error } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Quick basic validation
    if (!email.trim() || !password.trim()) {
      return;
    }

    await login(email, password);
  };

  return (
    <div className="w-full max-w-md mx-auto px-4 py-16 flex flex-col justify-center min-h-[80vh] animate-[fadeIn_0.5s_ease-out]">
      {/* Theme Toggler Header */}
      <div className="flex justify-end mb-6">
        <button 
          onClick={toggleTheme} 
          className="btn-icon-only text-lg cursor-pointer" 
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </div>

      {/* Login Card */}
      <div className="glass rounded-2xl p-8 border border-[var(--border-color)] shadow-xl relative overflow-hidden">
        {/* Subtle decorative glowing background gradients */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-[var(--color-primary)] opacity-10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-[var(--color-accent)] opacity-10 rounded-full blur-3xl pointer-events-none" />

        <div className="text-center mb-8 relative">
          <span className="home-logo text-4xl font-extrabold tracking-tight">amaze.</span>
          <p className="text-sm text-[var(--text-muted)] mt-2 font-medium">Welcome back! Sign in to continue</p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold text-center animate-[shake_0.4s_ease-in-out]">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 relative">
          {/* Email field */}
          <div className="form-group">
            <label className="form-label text-xs uppercase tracking-wider font-bold">Email Address</label>
            <input
              type="email"
              required
              className="form-input text-sm w-full py-2.5"
              placeholder="name@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={isLoading}
            />
          </div>

          {/* Password field */}
          <div className="form-group">
            <div className="flex justify-between items-center mb-1">
              <label className="form-label text-xs uppercase tracking-wider font-bold">Password</label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[11px] font-bold text-[var(--color-accent)] hover:underline outline-none cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? 'Hide Password' : 'Show Password'}
              </button>
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              className="form-input text-sm w-full py-2.5"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={isLoading}
            />
          </div>

          {/* Dummy creds hint */}
          <div className="text-[11px] text-[var(--text-muted)] leading-relaxed italic bg-[var(--bg-tertiary)] p-2.5 rounded-lg border border-[var(--border-color)]">
            💡 <strong>Demo Mode:</strong> Use any valid email address and password of 6+ characters.
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className={`btn btn-secondary border border-[var(--border-color)] hover:border-[var(--color-accent)]/40 hover:bg-[var(--bg-tertiary)] w-full py-3 mt-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 ${
              isLoading ? 'opacity-70 scale-[0.98]' : 'active:scale-[0.98]'
            }`}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-[var(--text-main)]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Signing In...
              </>
            ) : (
              '🔒 Sign In'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
