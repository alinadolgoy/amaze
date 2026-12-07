import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import { authenticateRequest } from '../_utils/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await authenticateRequest(req, res);
  if (!user) return;

  const { presetName, initialExercises } = req.body || {};

  if (!presetName) {
    return res.status(400).json({ error: 'Preset name is required to start a workout.' });
  }

  try {
    // 1. Prevent duplicate active sessions by checking if one already exists
    const { data: existingActive } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    if (existingActive) {
      return res.status(200).json({ activeWorkout: existingActive, message: 'Returned existing active workout.' });
    }

    // 2. Insert new active session row
    const { data: newWorkout, error } = await supabase
      .from('workouts')
      .insert({
        user_id: user.id,
        preset_name: presetName,
        status: 'active',
        active_state: { exercises: initialExercises || [] }
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to start workout:', error);
      return res.status(500).json({ error: 'Failed to initialize active workout session.' });
    }

    return res.status(200).json({ activeWorkout: newWorkout });
  } catch (err: unknown) {
    console.error('Start workout error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
