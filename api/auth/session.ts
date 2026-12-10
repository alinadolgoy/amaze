import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveSessionUser } from '../_utils/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user, error } = await resolveSessionUser(req, res);

    if (!user) {
      return res.status(401).json({ authenticated: false, error });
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
