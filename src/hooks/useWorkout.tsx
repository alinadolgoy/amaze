import { useState, useEffect, useRef, useCallback } from 'react';
import type { Exercise } from '../types';
import type { ActiveWorkout, WorkoutHistoryItem } from '../types/api';
import {
  getActiveWorkoutApi,
  startWorkoutApi,
  syncWorkoutApi,
  finishWorkoutApi,
  getWorkoutHistoryApi
} from '../utils/api';

export function useWorkout() {
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [history, setHistory] = useState<WorkoutHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Timer State
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [timerDuration, setTimerDuration] = useState<number>(0);
  const [timerRemaining, setTimerRemaining] = useState<number>(0);
  const [timerExerciseName, setTimerExerciseName] = useState<string>('');

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- AUDIO SYNTHESIS ENGINE ---
  const playSoundTone = useCallback((type: 'tick' | 'chime' | 'success') => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      if (type === 'tick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.05);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'success') {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(523.25, now);
        osc1.frequency.setValueAtTime(659.25, now + 0.1);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(783.99, now + 0.2);
        osc2.frequency.setValueAtTime(1046.50, now + 0.3);

        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        
        osc1.start(now);
        osc1.stop(now + 0.5);
        osc2.start(now + 0.2);
        osc2.stop(now + 0.5);
      } else if (type === 'chime') {
        const playTriad = (freq: number, start: number, length: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.15, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + length);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + length);
        };
        playTriad(523.25, now, 0.4);       // C5
        playTriad(659.25, now + 0.1, 0.4); // E5
        playTriad(783.99, now + 0.2, 0.4); // G5
        playTriad(1046.50, now + 0.3, 0.6);// C6
      }
    } catch (e) {
      console.warn("Web Audio API blocked or failed to run: ", e);
    }
  }, []);

  // --- API OPERATIONS ---
  const loadActiveWorkout = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await getActiveWorkoutApi();
      if (res.activeWorkout) {
        setActiveWorkout(res.activeWorkout);
        if (res.activeWorkout.active_state?.exercises) {
          setExercises(res.activeWorkout.active_state.exercises);
        }
      } else {
        setActiveWorkout(null);
        setExercises([]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      setError(null);
      const res = await getWorkoutHistoryApi();
      setHistory(res.history);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    }
  }, []);

  const startWorkout = useCallback(async (presetName: string, initialExercises: Exercise[]) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await startWorkoutApi(presetName, initialExercises);
      setActiveWorkout(res.activeWorkout);
      if (res.activeWorkout.active_state?.exercises) {
        setExercises(res.activeWorkout.active_state.exercises);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sync state to backend with a 3-second debounce
  const triggerDebouncedSync = useCallback((workoutId: string, currentExercises: Exercise[]) => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    syncTimeoutRef.current = setTimeout(async () => {
      try {
        await syncWorkoutApi(workoutId, currentExercises);
      } catch (err: unknown) {
        console.error('Failed to sync workout state to backend:', err);
      }
    }, 3000);
  }, []);

  const updateExercises = useCallback((updated: Exercise[]) => {
    setExercises(updated);
    if (activeWorkout) {
      triggerDebouncedSync(activeWorkout.id, updated);
    }
  }, [activeWorkout, triggerDebouncedSync]);

  const finishWorkout = useCallback(async () => {
    if (!activeWorkout) return;
    try {
      setIsLoading(true);
      setError(null);
      await finishWorkoutApi(activeWorkout.id, exercises);
      setActiveWorkout(null);
      setExercises([]);
      playSoundTone('success');
      // Reload history list immediately
      await loadHistory();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkout, exercises, playSoundTone, loadHistory]);

  const resetWorkout = useCallback(async () => {
    const updated = exercises.map(ex => ({
      ...ex,
      completedSets: Array(ex.sets).fill(null)
    }));
    updateExercises(updated);
    setTimerActive(false);
    setTimerRemaining(0);
    playSoundTone('success');
  }, [exercises, updateExercises, playSoundTone]);

  // Load active session on init
  useEffect(() => {
    let ignore = false;
    void (async () => {
      await Promise.resolve();
      if (!ignore) {
        await loadActiveWorkout();
        await loadHistory();
      }
    })();
    return () => {
      ignore = true;
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [loadActiveWorkout, loadHistory]);

  // --- TIMER LOGIC ---
  useEffect(() => {
    if (!timerActive) return;

    timerRef.current = setTimeout(() => {
      setTimerRemaining(prev => {
        if (prev <= 1) {
          setTimerActive(false);
          playSoundTone('chime');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timerActive, playSoundTone]);

  const startTimer = useCallback((duration: number, exerciseName: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTimerDuration(duration);
    setTimerRemaining(duration);
    setTimerExerciseName(exerciseName);
    setTimerActive(true);
  }, []);

  const adjustTimer = useCallback((seconds: number) => {
    setTimerRemaining(prev => Math.max(0, prev + seconds));
    setTimerDuration(prev => {
      const target = timerRemaining + seconds;
      return prev < target ? target : prev;
    });
  }, [timerRemaining]);

  const skipTimer = useCallback(() => {
    setTimerActive(false);
    setTimerRemaining(0);
  }, []);

  return {
    activeWorkout,
    exercises,
    history,
    isLoading,
    error,
    startWorkout,
    updateExercises,
    finishWorkout,
    resetWorkout,
    loadHistory,
    loadActiveWorkout,
    // Timer
    timerActive,
    timerDuration,
    timerRemaining,
    timerExerciseName,
    startTimer,
    adjustTimer,
    skipTimer,
    // Sound
    playSoundTone
  };
}
