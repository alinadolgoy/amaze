import type { VercelRequest, VercelResponse } from '@vercel/node';
import { parseCookie, stringifySetCookie } from 'cookie';
import { supabase } from './supabase.js';

const isProd = process.env.NODE_ENV === 'production';

export function getCookies(req: VercelRequest): Record<string, string | undefined> {
  return parseCookie(req.headers.cookie || '');
}

export function setSessionCookies(
  res: VercelResponse,
  accessToken: string,
  refreshToken: string,
  expiresIn: number = 3600
) {
  const accessCookie = stringifySetCookie({
    name: 'sb-access-token',
    value: accessToken,
    path: '/',
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: expiresIn
  });

  const refreshCookie = stringifySetCookie({
    name: 'sb-refresh-token',
    value: refreshToken,
    path: '/',
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 // 30 days
  });

  res.setHeader('Set-Cookie', [accessCookie, refreshCookie]);
}

export function clearSessionCookies(res: VercelResponse) {
  const accessCookie = stringifySetCookie({
    name: 'sb-access-token',
    value: '',
    path: '/',
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 0
  });

  const refreshCookie = stringifySetCookie({
    name: 'sb-refresh-token',
    value: '',
    path: '/',
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 0
  });

  res.setHeader('Set-Cookie', [accessCookie, refreshCookie]);
}

export async function resolveSessionUser(req: VercelRequest, res: VercelResponse) {
  const cookies = getCookies(req);
  const token = cookies['sb-access-token'];
  const refreshToken = cookies['sb-refresh-token'];

  if (!token && !refreshToken) {
    return { user: null, error: 'No active session cookie found.' };
  }

  let user = null;
  let error: unknown = null;

  if (token) {
    const result = await supabase.auth.getUser(token);
    user = result.data.user;
    error = result.error;
  }

  // If access token is missing or expired, attempt silent session refresh
  if ((!token || error || !user) && refreshToken) {
    const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession({
      refresh_token: refreshToken
    });

    if (!refreshError && refreshData.session && refreshData.user) {
      setSessionCookies(
        res,
        refreshData.session.access_token,
        refreshData.session.refresh_token,
        refreshData.session.expires_in
      );
      return { user: refreshData.user, error: null };
    }

    clearSessionCookies(res);
    return { user: null, error: 'Session expired.' };
  }

  if (error || !user) {
    clearSessionCookies(res);
    return { user: null, error: 'Session invalid or expired.' };
  }

  return { user, error: null };
}

export async function authenticateRequest(req: VercelRequest, res: VercelResponse) {
  const { user, error } = await resolveSessionUser(req, res);

  if (!user) {
    res.status(401).json({ error: `Unauthorized: ${error}` });
    return null;
  }

  return user;
}
