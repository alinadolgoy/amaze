import React, { useState } from 'react';
import type { Exercise } from '../../types';

interface EditExerciseModalProps {
  exercise: Exercise;
  onClose: () => void;
  onSave: (updated: Exercise) => void;
  onDelete: (exerciseId: string) => void;
}

export const EditExerciseModal: React.FC<EditExerciseModalProps> = ({
  exercise,
  onClose,
  onSave,
  onDelete
}) => {
  const [name, setName] = useState<string>(exercise.name);
  const [weight, setWeight] = useState<number>(exercise.weight);
  const [sets, setSets] = useState<number>(exercise.sets);
  const [reps, setReps] = useState<number>(exercise.reps);
  const [restDuration, setRestDuration] = useState<number>(exercise.restDuration);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Recalculate completed sets array length if sets count changed
    let newCompletedSets = [...exercise.completedSets];
    if (sets > exercise.sets) {
      const diff = sets - exercise.sets;
      newCompletedSets = [...newCompletedSets, ...Array<number | null>(diff).fill(null)];
    } else if (sets < exercise.sets) {
      newCompletedSets = newCompletedSets.slice(0, sets);
    }

    onSave({
      ...exercise,
      name,
      weight,
      sets,
      reps,
      restDuration,
      completedSets: newCompletedSets
    });
  };

  return (
    <div className="modal-overlay">
      <form onSubmit={handleSubmit} className="modal-content glass">
        <div className="modal-header">
          <h3 className="modal-title">Customize Exercise</h3>
          <button type="button" onClick={onClose} className="card-options-btn">✕</button>
        </div>

        <div className="form-group">
          <label className="form-label">Exercise Name</label>
          <input
            type="text"
            required
            className="form-input"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Target Weight</label>
          <div className="weight-adjuster">
            <input
              type="number"
              required
              step="0.5"
              className="form-input"
              style={{ flex: 1 }}
              value={weight}
              onChange={e => setWeight(parseFloat(e.target.value) || 0)}
            />
            <button
              type="button"
              onClick={() => setWeight(prev => Math.max(0, prev - 2.5))}
              className="adjust-btn"
            >
              -2.5
            </button>
            <button
              type="button"
              onClick={() => setWeight(prev => prev + 2.5)}
              className="adjust-btn"
            >
              +2.5
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Sets</label>
            <input
              type="number"
              required
              min="1"
              max="10"
              className="form-input"
              value={sets}
              onChange={e => setSets(parseInt(e.target.value) || 5)}
            />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Reps per Set</label>
            <input
              type="number"
              required
              min="1"
              max="20"
              className="form-input"
              value={reps}
              onChange={e => setReps(parseInt(e.target.value) || 5)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Rest Duration (Seconds)</label>
          <div className="weight-adjuster">
            <input
              type="number"
              required
              min="10"
              step="10"
              className="form-input"
              style={{ flex: 1 }}
              value={restDuration}
              onChange={e => setRestDuration(parseInt(e.target.value) || 90)}
            />
            <button
              type="button"
              onClick={() => setRestDuration(prev => Math.max(10, prev - 30))}
              className="adjust-btn"
            >
              -30s
            </button>
            <button
              type="button"
              onClick={() => setRestDuration(prev => prev + 30)}
              className="adjust-btn"
            >
              +30s
            </button>
          </div>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            onClick={() => onDelete(exercise.id)}
            className="btn btn-secondary"
            style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: 'var(--color-danger)', border: 'none', marginRight: 'auto' }}
          >
            🗑️ Delete
          </button>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
};
