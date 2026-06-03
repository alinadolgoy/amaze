import React, { useState } from 'react';

interface AddExerciseModalProps {
  onClose: () => void;
  onAdd: (name: string, weight: number, sets: number, reps: number, restDuration: number) => void;
}

export const AddExerciseModal: React.FC<AddExerciseModalProps> = ({
  onClose,
  onAdd
}) => {
  const [name, setName] = useState<string>('');
  const [weight, setWeight] = useState<number>(40);
  const [sets, setSets] = useState<number>(5);
  const [reps, setReps] = useState<number>(5);
  const [restDuration, setRestDuration] = useState<number>(90);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name, weight, sets, reps, restDuration);
  };

  return (
    <div className="modal-overlay">
      <form onSubmit={handleSubmit} className="modal-content glass">
        <div className="modal-header">
          <h3 className="modal-title">Add Exercise</h3>
          <button type="button" onClick={onClose} className="card-options-btn">✕</button>
        </div>

        <div className="form-group">
          <label className="form-label">Exercise Name</label>
          <input
            type="text"
            placeholder="e.g. Incline Bench Press"
            required
            className="form-input"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Starting Weight (kg)</label>
          <input
            type="number"
            required
            step="0.5"
            className="form-input"
            value={weight}
            onChange={e => setWeight(parseFloat(e.target.value) || 0)}
          />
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
            <label className="form-label">Target Reps</label>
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
          <input
            type="number"
            required
            min="10"
            step="5"
            className="form-input"
            value={restDuration}
            onChange={e => setRestDuration(parseInt(e.target.value) || 90)}
          />
        </div>

        <div className="modal-actions">
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Add to Workout
          </button>
        </div>
      </form>
    </div>
  );
};
