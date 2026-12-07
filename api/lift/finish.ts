import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import { authenticateRequest } from '../_utils/auth.js';

interface FinishedExercise {
  name: string;
  weight: number;
  weightUnit?: string;
  sets: number;
  reps: number;
  completedSets?: Array<number | null>;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await authenticateRequest(req, res);
  if (!user) return;

  const { workoutId, exercises } = req.body || {};

  if (!workoutId || !exercises || !Array.isArray(exercises)) {
    return res.status(400).json({ error: 'Workout ID and final exercises array are required.' });
  }

  try {
    // 1. Mark the workout status as 'completed' and clear temporary JSON state
    const { error: headerError } = await supabase
      .from('workouts')
      .update({
        status: 'completed',
        active_state: null,
        completed_at: new Date().toISOString()
      })
      .eq('id', workoutId)
      .eq('user_id', user.id)
      .eq('status', 'active');

    if (headerError) {
      console.error('Failed to update workout status to completed:', headerError);
      return res.status(500).json({ error: 'Failed to update workout status to completed.' });
    }

    // 2. Map exercises for batch relational insertion
    const exercisesToInsert = (exercises as FinishedExercise[]).map(ex => ({
      workout_id: workoutId,
      name: ex.name,
      weight: ex.weight,
      weight_unit: ex.weightUnit || 'kg',
      sets: ex.sets,
      reps: ex.reps,
      completed_sets: ex.completedSets || []
    }));

    const { error: exercisesError } = await supabase
      .from('workout_exercises')
      .insert(exercisesToInsert);

    if (exercisesError) {
      console.error('Failed to normalize completed exercises in database:', exercisesError);
      return res.status(500).json({ error: 'Failed to normalize completed exercises in database.' });
    }

    return res.status(200).json({ success: true, message: 'Workout completed and logged successfully.' });
  } catch (err: unknown) {
    console.error('Finish workout error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
