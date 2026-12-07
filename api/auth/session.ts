import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import { getCookies, setSessionCookies, clearSessionCookies } from '../_utils/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const cookies = getCookies(req);
  const token = cookies['sb-access-token'];
  const refreshToken = cookies['sb-refresh-token'];

  if (!token && !refreshToken) {
    return res.status(401).json({ authenticated: false, error: 'No active session cookie found.' });
  }

  try {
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
        user = refreshData.user;
        setSessionCookies(
          res,
          refreshData.session.access_token,
          refreshData.session.refresh_token,
          refreshData.session.expires_in
        );
      } else {
        clearSessionCookies(res);
        return res.status(401).json({ authenticated: false, error: 'Session expired.' });
      }
    } else if (error || !user) {
      clearSessionCookies(res);
      return res.status(401).json({ authenticated: false, error: 'Session invalid or expired.' });
    }

    return res.status(200).json({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email
      }
    });
  } catch (err: unknown) {
    console.error('Session error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
