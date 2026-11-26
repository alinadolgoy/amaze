import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase';
import { getCookies, setSessionCookies, clearSessionCookies } from '../_utils/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const cookies = getCookies(req);
  const token = cookies['sb-access-token'];
  const refreshToken = cookies['sb-refresh-token'];

  if (!token) {
    return res.status(401).json({ authenticated: false, error: 'No active session cookie found.' });
  }

  try {
    const { data: { user: initialUser }, error } = await supabase.auth.getUser(token);
    let user = initialUser;

    // If access token is expired, attempt silent session refresh
    if ((error || !user) && refreshToken) {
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
