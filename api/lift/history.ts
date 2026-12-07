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
    const { data: history, error } = await supabase
      .from('workouts')
      .select(`
        id,
        preset_name,
        completed_at,
        created_at,
        workout_exercises (
          id,
          name,
          weight,
          weight_unit,
          sets,
          reps,
          completed_sets
        )
      `)
      .eq('user_id', user.id)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false });

    if (error) {
      console.error('Failed to get workout history:', error);
      return res.status(500).json({ error: 'Failed to retrieve completed workouts history.' });
    }

    return res.status(200).json({ history });
  } catch (err: unknown) {
    console.error('History error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
