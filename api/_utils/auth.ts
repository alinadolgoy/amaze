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

export async function authenticateRequest(req: VercelRequest, res: VercelResponse) {
  const cookies = getCookies(req);
  const token = cookies['sb-access-token'];

  if (!token) {
    res.status(401).json({ error: 'Unauthorized: No active session cookie found.' });
    return null;
  }

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    res.status(401).json({ error: 'Unauthorized: Session invalid or expired.' });
    return null;
  }

  return user;
}
