import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import { authenticateRequest } from '../_utils/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await authenticateRequest(req, res);
  if (!user) return;

  const { workoutId, exercises } = req.body || {};

  if (!workoutId || !exercises) {
    return res.status(400).json({ error: 'Workout ID and exercises state are required.' });
  }

  try {
    const { error } = await supabase
      .from('workouts')
      .update({ active_state: { exercises } })
      .eq('id', workoutId)
      .eq('user_id', user.id)
      .eq('status', 'active');

    if (error) {
      console.error('Failed to sync workout:', error);
      return res.status(500).json({ error: 'Failed to sync active state.' });
    }

    return res.status(200).json({ success: true, message: 'Workout state synced.' });
  } catch (err: unknown) {
    console.error('Sync workout error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
