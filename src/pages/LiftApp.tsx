import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Exercise } from '../types';
import { useWorkout } from '../hooks/useWorkout';
import { getPreferencesApi, updatePreferencesApi } from '../utils/api';
import { ExerciseCard } from './lift/ExerciseCard';
import { RestTimer } from './lift/RestTimer';
import { EditExerciseModal } from './lift/EditExerciseModal';
import { AddExerciseModal } from './lift/AddExerciseModal';
import { WorkoutHistory } from './lift/WorkoutHistory';

interface LiftAppProps {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

const PRESETS: Record<string, Omit<Exercise, 'completedSets'>[]> = {
  'Workout A': [
    { id: 'squat', name: 'Barbell Squat', weight: 60, weightUnit: 'kg', sets: 5, reps: 5, restDuration: 90 },
    { id: 'bench', name: 'Barbell Bench Press', weight: 40, weightUnit: 'kg', sets: 5, reps: 5, restDuration: 90 },
    { id: 'row', name: 'Barbell Row', weight: 35, weightUnit: 'kg', sets: 5, reps: 5, restDuration: 90 },
  ],
  'Workout B': [
    { id: 'squat-b', name: 'Barbell Squat', weight: 60, weightUnit: 'kg', sets: 5, reps: 5, restDuration: 90 },
    { id: 'ohp', name: 'Overhead Press', weight: 25, weightUnit: 'kg', sets: 5, reps: 5, restDuration: 90 },
    { id: 'deadlift', name: 'Deadlift', weight: 70, weightUnit: 'kg', sets: 1, reps: 5, restDuration: 180 },
  ],
};

export default function LiftApp({ theme, toggleTheme }: LiftAppProps) {
  const navigate = useNavigate();
  
  // --- WORKOUT ENGINE HOOK ---
  const {
    activeWorkout,
    exercises: syncedExercises,
    history,
    isLoading,
    error,
    startWorkout,
    updateExercises,
    finishWorkout,
    resetWorkout,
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
  } = useWorkout();

  // --- LOCAL NAVIGATION & TAB STATE ---
  const [activePane, setActivePane] = useState<'workout' | 'history'>('workout');
  const getDefaultPresetExercises = (tabName: string): Exercise[] => {
    const presetExercises = PRESETS[tabName] || [];
    return presetExercises.map(ex => ({
      ...ex,
      completedSets: Array<number | null>(ex.sets).fill(null)
    }));
  };

  const [activePresetTab, setActivePresetTab] = useState<string>('Workout A');
  const [savedPresets, setSavedPresets] = useState<Record<string, Exercise[]>>({});

  // --- LOCAL PRE-START EXERCISES STATE (hydrated from Supabase user_preferences) ---
  const [localExercises, setLocalExercises] = useState<Exercise[]>(() =>
    getDefaultPresetExercises('Workout A')
  );

  useEffect(() => {
    let cancelled = false;
    getPreferencesApi()
      .then(({ preferences }) => {
        if (cancelled) return;
        const presets = preferences.liftPresets || {};
        setSavedPresets(presets);
        if (Array.isArray(presets['Workout A']) && presets['Workout A'].length > 0) {
          setLocalExercises(presets['Workout A']);
        }
      })
      .catch((err) => {
        console.error('Failed to load lift presets:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentTab = activeWorkout?.preset_name || activePresetTab;

  const handlePresetTabChange = (tabName: string) => {
    setActivePresetTab(tabName);
    const saved = savedPresets[tabName];
    if (Array.isArray(saved) && saved.length > 0) {
      setLocalExercises(saved);
      return;
    }
    setLocalExercises(getDefaultPresetExercises(tabName));
  };

  // --- MODAL STATE ---
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Helper to update pre-start exercises and persist to Supabase user_preferences
  const updateLocalExercises = (updated: Exercise[]) => {
    setLocalExercises(updated);
    const nextPresets = { ...savedPresets, [activePresetTab]: updated };
    setSavedPresets(nextPresets);
    updatePreferencesApi({ liftPresets: nextPresets }).catch((err) => {
      console.error('Failed to save lift presets:', err);
    });
  };

  // --- ACTIONS ---
  const handleStartWorkout = () => {
    // Start active workout in backend database with current customized exercise list
    startWorkout(activePresetTab, localExercises);
  };

  const handleBubbleClick = (exerciseId: string, setIndex: number, maxReps: number) => {
    if (!activeWorkout) return; // Clicking bubbles is a no-op before explicitly starting the session

    playSoundTone('tick');
    const updated = syncedExercises.map(ex => {
      if (ex.id === exerciseId) {
        const newCompletedSets = [...ex.completedSets];
        const currentVal = newCompletedSets[setIndex];

        if (currentVal === null) {
          newCompletedSets[setIndex] = maxReps;
          startTimer(ex.restDuration, ex.name);
        } else if (currentVal === 0) {
          newCompletedSets[setIndex] = null;
        } else {
          newCompletedSets[setIndex] = currentVal - 1;
          startTimer(ex.restDuration, ex.name);
        }
        return { ...ex, completedSets: newCompletedSets };
      }
      return ex;
    });
    updateExercises(updated);
  };

  const handleEditSave = (updatedEx: Exercise) => {
    if (activeWorkout) {
      const updated = syncedExercises.map(ex => (ex.id === updatedEx.id ? updatedEx : ex));
      updateExercises(updated);
    } else {
      const updated = localExercises.map(ex => (ex.id === updatedEx.id ? updatedEx : ex));
      updateLocalExercises(updated);
    }
    setEditingExercise(null);
  };

  const handleEditDelete = (id: string) => {
    if (activeWorkout) {
      const updated = syncedExercises.filter(ex => ex.id !== id);
      updateExercises(updated);
    } else {
      const updated = localExercises.filter(ex => ex.id !== id);
      updateLocalExercises(updated);
    }
    setEditingExercise(null);
  };

  const handleAddExercise = (
    name: string,
    weight: number,
    sets: number,
    reps: number,
    restDuration: number
  ) => {
    const customId = `custom-${Date.now()}`;
    const newEx: Exercise = {
      id: customId,
      name,
      weight,
      weightUnit: 'kg',
      sets,
      reps,
      restDuration,
      completedSets: Array<number | null>(sets).fill(null)
    };

    if (activeWorkout) {
      updateExercises([...syncedExercises, newEx]);
    } else {
      updateLocalExercises([...localExercises, newEx]);
    }
    setIsAddModalOpen(false);
  };

  // --- STATS CALCULATIONS ---
  const currentExercises = activeWorkout ? syncedExercises : localExercises;

  const totalVolume = currentExercises.reduce((acc, ex) => {
    const completedReps = ex.completedSets.reduce<number>((sum, reps) => sum + (reps || 0), 0);
    return acc + (completedReps * ex.weight);
  }, 0);

  const setsCompleted = currentExercises.reduce((acc, ex) => {
    const completed = ex.completedSets.filter(reps => reps !== null).length;
    return acc + completed;
  }, 0);

  const totalSets = currentExercises.reduce((acc, ex) => acc + ex.sets, 0);

  return (
    <div className="app-container">
      {/* HEADER SECTION */}
      <header className="app-header glass">
        <div className="logo-section">
          <div className="barbell-logo">💪</div>
          <div className="logo-text">
            <h1>LiftApp</h1>
            <p>Smart Lifting Timer & Counters</p>
          </div>
        </div>
        <div className="header-actions">
          <button onClick={() => navigate('/')} className="btn btn-secondary">
            🏠 Hub
          </button>
          <button onClick={toggleTheme} className="btn-icon-only" aria-label="Toggle theme">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          {activeWorkout && activePane === 'workout' && (
            <button onClick={resetWorkout} className="btn btn-secondary">
              🔄 Reset
            </button>
          )}
        </div>
      </header>

      {/* TOP TIMELINE / TAB SELECTOR */}
      <section className="workout-selector glass" style={{ marginBottom: '16px' }}>
        <div className="preset-tabs" style={{ width: '100%', justifyContent: 'center' }}>
          <button
            onClick={() => setActivePane('workout')}
            className={`tab-btn ${activePane === 'workout' ? 'active' : ''}`}
            style={{ flex: 1, textAlign: 'center' }}
          >
            🏋️‍♂️ Lift Tracker
          </button>
          <button
            onClick={() => setActivePane('history')}
            className={`tab-btn ${activePane === 'history' ? 'active' : ''}`}
            style={{ flex: 1, textAlign: 'center' }}
          >
            📅 Training History
          </button>
        </div>
      </section>

      {/* ERROR BANNER */}
      {error && (
        <div className="error-banner glass" style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', color: '#ef4444', marginBottom: '16px', display: 'flex', justifyContent: 'space-between' }}>
          <span>⚠️ {error}</span>
        </div>
      )}

      {/* LOADING SCREEN */}
      {isLoading ? (
        <div className="empty-workout glass" style={{ padding: '64px 32px' }}>
          <div className="spinner" style={{ border: '4px solid rgba(255,255,255,0.1)', borderLeftColor: 'var(--color-primary)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }}></div>
          <p>Syncing session with database...</p>
        </div>
      ) : activePane === 'history' ? (
        <WorkoutHistory history={history} />
      ) : (
        /* WORKOUT VIEW (ACTIVE OR CONFIGURATION MODE) */
        <>
          {/* ROUTINE TABS SELECTOR */}
          <section className="workout-selector glass" style={{ marginBottom: '20px' }}>
            <div className="preset-tabs" style={{ width: '100%', justifyContent: 'space-between' }}>
              {Object.keys(PRESETS).map(key => (
                <button
                  key={key}
                  disabled={!!activeWorkout} // Lock preset toggles during active sessions
                  onClick={() => handlePresetTabChange(key)}
                  className={`tab-btn ${currentTab === key ? 'active' : ''}`}
                  style={{ flex: 1, textAlign: 'center' }}
                >
                  {key}
                </button>
              ))}
              <button
                disabled={!!activeWorkout}
                onClick={() => handlePresetTabChange('Custom Routine')}
                className={`tab-btn ${currentTab === 'Custom Routine' ? 'active' : ''}`}
                style={{ flex: 1, textAlign: 'center' }}
              >
                Custom Routine
              </button>
            </div>
          </section>

          {/* ACTIVE STATUS BANNER OR STATS BAR */}
          {!activeWorkout ? (
            <div className="glass" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.01)', marginBottom: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Mode</span>
                <span style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--color-primary)' }}>⚙️ Customizing Routine ({activePresetTab})</span>
              </div>
              <button onClick={handleStartWorkout} className="btn btn-primary" style={{ padding: '8px 24px', fontWeight: 600 }}>
                🚀 Start Session
              </button>
            </div>
          ) : (
            <section className="workout-selector glass" style={{ marginBottom: '20px', padding: '16px' }}>
              <div className="workout-stats" style={{ width: '100%', display: 'flex', justifyContent: 'space-around' }}>
                <div className="stat-item" style={{ textAlign: 'center' }}>
                  <span className="stat-label" style={{ display: 'block', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' }}>Volume</span>
                  <span className="stat-val" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-primary)' }}>{totalVolume} kg</span>
                </div>
                <div className="stat-item" style={{ textAlign: 'center' }}>
                  <span className="stat-label" style={{ display: 'block', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' }}>Progress</span>
                  <span className="stat-val" style={{ fontSize: '1.5rem', fontWeight: 700 }}>{setsCompleted} / {totalSets} Sets</span>
                </div>
              </div>
            </section>
          )}

          {/* EXERCISES GRID */}
          {currentExercises.length === 0 ? (
            <div className="empty-workout glass" style={{ padding: '48px 24px' }}>
              <span style={{ fontSize: '48px' }}>🏋️‍♂️</span>
              <h2 className="empty-title">Empty Routine</h2>
              <p className="empty-desc">Your custom routine is currently empty. Tap the button below to add your first movement!</p>
              <button onClick={() => setIsAddModalOpen(true)} className="btn btn-primary">
                ➕ Add First Exercise
              </button>
            </div>
          ) : (
            <section className="exercises-grid">
              {currentExercises.map((ex) => (
                <ExerciseCard
                  key={ex.id}
                  exercise={ex}
                  onBubbleClick={handleBubbleClick}
                  onEditClick={setEditingExercise}
                />
              ))}
            </section>
          )}

          {/* FOOTER ACTIONS */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '24px', marginBottom: '32px' }}>
            <button onClick={() => setIsAddModalOpen(true)} className="btn btn-secondary" style={{ paddingInline: '24px' }}>
              ➕ Add Exercise
            </button>
            {activeWorkout ? (
              <button onClick={finishWorkout} className="btn btn-primary" style={{ paddingInline: '32px', backgroundColor: 'var(--color-primary)', border: 'none' }}>
                🏁 Finish Workout
              </button>
            ) : (
              <button onClick={handleStartWorkout} className="btn btn-primary" style={{ paddingInline: '32px' }}>
                🚀 Start Session
              </button>
            )}
          </div>

          {/* REST TIMER FLOATING PANEL */}
          {timerActive && timerRemaining > 0 && (
            <RestTimer
              timerRemaining={timerRemaining}
              timerDuration={timerDuration}
              timerExerciseName={timerExerciseName}
              onAdjustTimer={adjustTimer}
              onSkipTimer={skipTimer}
            />
          )}
        </>
      )}

      {/* MODALS */}
      {editingExercise && (
        <EditExerciseModal
          exercise={editingExercise}
          onClose={() => setEditingExercise(null)}
          onSave={handleEditSave}
          onDelete={handleEditDelete}
        />
      )}

      {isAddModalOpen && (
        <AddExerciseModal
          onClose={() => setIsAddModalOpen(false)}
          onAdd={handleAddExercise}
        />
      )}
    </div>
  );
}
