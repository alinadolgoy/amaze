import React from 'react';
import type { Exercise } from '../../types';

interface ExerciseCardProps {
  exercise: Exercise;
  onBubbleClick: (exerciseId: string, setIndex: number, maxReps: number) => void;
  onEditClick: (exercise: Exercise) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  onBubbleClick,
  onEditClick
}) => {
  const isCompleted = exercise.completedSets.every(s => s !== null);

  return (
    <div className={`exercise-card glass ${isCompleted ? 'completed' : ''}`}>
      <div className="card-header">
        <div className="exercise-info">
          <h3 className="exercise-name">{exercise.name}</h3>
          <div className="exercise-target">
            <span className="target-badge">{exercise.weight} {exercise.weightUnit}</span>
            <span>Target: {exercise.sets} sets of {exercise.reps} reps</span>
          </div>
        </div>
        <button
          onClick={() => onEditClick(exercise)}
          className="card-options-btn"
          title="Customize Exercise"
        >
          ✏️ Edit
        </button>
      </div>

      <div className="sets-tracker">
        <div className="sets-header">
          <span>Set & Rep Progression</span>
          <span>Tap bubble to log set</span>
        </div>
        <div className="sets-row">
          {exercise.completedSets.map((repsDone, idx) => {
            let bubbleClass = 'empty';
            let label = `${idx + 1}`;

            if (repsDone !== null) {
              label = `${repsDone}`;
              if (repsDone === exercise.reps) {
                bubbleClass = 'completed';
              } else if (repsDone > 0) {
                bubbleClass = 'partial';
              } else {
                bubbleClass = 'failed';
              }
            }

            return (
              <button
                key={idx}
                onClick={() => onBubbleClick(exercise.id, idx, exercise.reps)}
                className={`rep-bubble ${bubbleClass}`}
              >
                {repsDone === null ? '' : label}
                <span className="rep-bubble-label">S{idx + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card-footer">
        <div className="footer-item">
          ⏱️ Rest: {exercise.restDuration}s
        </div>
        <div className="footer-item">
          Target Reps: {exercise.reps}
        </div>
      </div>
    </div>
  );
};
