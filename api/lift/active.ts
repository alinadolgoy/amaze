import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import { authenticateRequest } from '../_utils/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await authenticateRequest(req, res);
  if (!user) return;

  try {
    const { data: activeWorkout, error } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    if (error) {
      console.error('Failed to get active workout:', error);
      return res.status(500).json({ error: 'Failed to retrieve active session.' });
    }

    return res.status(200).json({ activeWorkout });
  } catch (err: unknown) {
    console.error('Active workout error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
