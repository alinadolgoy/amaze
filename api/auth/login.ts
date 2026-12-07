import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import { setSessionCookies } from '../_utils/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error || !data.session || !data.user) {
      return res.status(401).json({ error: error?.message || 'Invalid email or password.' });
    }

    setSessionCookies(
      res,
      data.session.access_token,
      data.session.refresh_token,
      data.session.expires_in
    );

    return res.status(200).json({
      message: 'Login successful',
      user: {
        id: data.user.id,
        email: data.user.email
      }
    });
  } catch (err: unknown) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
