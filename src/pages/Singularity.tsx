import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getSingularityTasksApi,
  createSingularityTaskApi,
  updateSingularityTaskApi,
  deleteSingularityTaskApi
} from '../utils/api';
import type { SingularityTask } from '../types/api';

interface SingularityProps {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

export default function Singularity({ theme, toggleTheme }: SingularityProps) {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<SingularityTask[]>([]);
  const [newIndexText, setNewIndexText] = useState<string>('');

  const inputRef = useRef<HTMLInputElement>(null);

  // Load tasks from database on mount
  useEffect(() => {
    let cancelled = false;
    getSingularityTasksApi()
      .then(({ tasks: fetched }) => {
        if (!cancelled) setTasks(fetched);
      })
      .catch((err) => {
        console.error('Failed to load singularity tasks:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // --- DOPAMINE POP SOUND (Web Audio API) ---
  const playPopTone = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      // Low pitch to high pitch rapid slide for a satisfying "pop/bubble" click sound
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(1000, now + 0.08);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {
      console.warn("Web Audio failed: ", e);
    }
  };

  // --- ACTIONS ---
  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newIndexText.trim();
    if (!trimmed) return;

    setNewIndexText('');
    inputRef.current?.focus();

    try {
      const { task } = await createSingularityTaskApi(trimmed);
      setTasks(prev => [task, ...prev]);
    } catch (err) {
      console.error('Failed to create task:', err);
    }
  };

  const handleToggleComplete = async (id: string) => {
    const target = tasks.find(t => t.id === id);
    if (!target) return;

    const nextCompleted = !target.completed;
    if (nextCompleted) {
      playPopTone(); // Play satisfying dopamine hit sound on complete!
    }

    setTasks(prev => prev.map(t => (t.id === id ? { ...t, completed: nextCompleted } : t)));

    try {
      await updateSingularityTaskApi(id, { completed: nextCompleted });
    } catch (err) {
      console.error('Failed to update task:', err);
      setTasks(prev => prev.map(t => (t.id === id ? { ...t, completed: target.completed } : t)));
    }
  };

  const handleDeleteTask = async (id: string) => {
    const previous = tasks;
    setTasks(prev => prev.filter(t => t.id !== id));

    try {
      await deleteSingularityTaskApi(id);
    } catch (err) {
      console.error('Failed to delete task:', err);
      setTasks(previous);
    }
  };

  return (
    <div className="app-container">
      {/* HEADER SECTION */}
      <header className="app-header glass">
        <div className="logo-section">
          <div className="barbell-logo" style={{ background: 'linear-gradient(135deg, #a855f7, #6366f1)' }}>●</div>
          <div className="logo-text">
            <h1>Singularity</h1>
            <p>Your Infinite Task Void</p>
          </div>
        </div>
        <div className="header-actions">
          <button onClick={() => navigate('/')} className="btn btn-secondary">
            🏠 Hub
          </button>
          <button onClick={toggleTheme} className="btn-icon-only" aria-label="Toggle theme">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {/* QUICK CAPTURE INPUT BAR */}
      <section className="workout-selector glass" style={{ padding: '8px' }}>
        <form onSubmit={handleAddTask} className="capture-box" style={{ borderStyle: 'solid', borderColor: 'var(--border-color)', borderWidth: '1px' }}>
          <input
            ref={inputRef}
            type="text"
            className="capture-input"
            placeholder="Throw a task into the Singularity..."
            value={newIndexText}
            onChange={e => setNewIndexText(e.target.value)}
            autoFocus
          />
          <button type="submit" className="btn btn-primary" style={{ paddingInline: '16px', borderRadius: '10px', background: 'linear-gradient(135deg, #a855f7, #6366f1)', color: '#fff' }}>
            Add
          </button>
        </form>
      </section>

      {/* TASK LIST CARDS GRID */}
      {tasks.length === 0 ? (
        <div className="empty-workout glass" style={{ padding: '64px 32px' }}>
          <span style={{ fontSize: '48px' }}>●</span>
          <h2 className="empty-title" style={{ marginTop: '16px' }}>The Singularity is Empty</h2>
          <p className="empty-desc">Your daily task void is clear. Capture your first task at the top to draw it into orbit.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {tasks.map(task => (
            <div
              key={task.id}
              onClick={() => handleToggleComplete(task.id)}
              className={`calm-task-card glass ${task.completed ? 'completed' : ''}`}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: '10px',
                border: task.completed ? '1px solid var(--border-color)' : '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(30, 30, 40, 0.4)',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, textAlign: 'left' }}>
                {/* Custom Styled Checkbox */}
                <div
                  className={`calm-checkbox ${task.completed ? 'checked' : ''}`}
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%', // Premium circular checkmark
                    border: '2px solid var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: task.completed ? 'var(--color-primary)' : 'transparent',
                    borderColor: task.completed ? 'var(--color-primary)' : 'var(--text-muted)'
                  }}
                >
                  {task.completed && (
                    <span style={{ fontSize: '10px', color: '#000', fontWeight: 'bold' }}>✓</span>
                  )}
                </div>
                <span
                  className={`calm-task-text ${task.completed ? 'strikethrough' : ''}`}
                  style={{
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    color: task.completed ? 'var(--text-muted)' : '#e0e0e0',
                    textDecoration: task.completed ? 'line-through' : 'none'
                  }}
                >
                  {task.text}
                </span>
              </div>
              
              {/* Delete Action Trigger */}
              <button
                onClick={(e) => {
                  e.stopPropagation(); // Avoid triggering check toggle
                  handleDeleteTask(task.id);
                }}
                className="card-options-btn"
                style={{
                  color: 'rgba(239, 68, 68, 0.6)',
                  background: 'none',
                  border: 'none',
                  fontSize: '0.85rem',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
                title="Remove task"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
