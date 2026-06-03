import React from 'react';
import type { WorkoutHistoryItem } from '../../types/api';

interface WorkoutHistoryProps {
  history: WorkoutHistoryItem[];
}

export const WorkoutHistory: React.FC<WorkoutHistoryProps> = ({ history }) => {
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(undefined, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  const calculateVolume = (item: WorkoutHistoryItem) => {
    return item.workout_exercises.reduce((totalVol, ex) => {
      const repsCompleted = ex.completed_sets.reduce<number>((sum, reps) => sum + (reps || 0), 0);
      return totalVol + (repsCompleted * ex.weight);
    }, 0);
  };

  if (history.length === 0) {
    return (
      <div className="empty-workout glass">
        <h2 className="empty-title">No Workout History</h2>
        <p className="empty-desc">Your completed workouts will appear here in a clean training timeline once you log your first session.</p>
      </div>
    );
  }

  return (
    <div className="history-timeline">
      {history.map((workout) => {
        const volume = calculateVolume(workout);
        return (
          <div key={workout.id} className="history-card glass">
            <div className="history-header">
              <div>
                <h3 className="history-title">
                  {workout.preset_name}
                </h3>
                <span className="history-date">
                  {formatDate(workout.completed_at || workout.created_at)}
                </span>
              </div>
              <div className="history-stats">
                <span className="history-stats-label">Volume</span>
                <span className="history-stats-val">{volume} kg</span>
              </div>
            </div>

            <div className="history-exercises">
              {workout.workout_exercises.map((ex) => (
                <div key={ex.id} className="history-exercise-row">
                  <div>
                    <span className="history-exercise-name">{ex.name}</span>
                    <span className="history-exercise-weight">
                      {ex.weight} {ex.weight_unit}
                    </span>
                  </div>
                  <div className="history-sets">
                    {ex.completed_sets.map((reps, idx) => {
                      let bubbleClass = 'failed';
                      if (reps === ex.reps) {
                        bubbleClass = 'completed';
                      } else if (reps !== null && reps > 0) {
                        bubbleClass = 'partial';
                      }

                      return (
                        <span
                          key={idx}
                          className={`history-set-bubble ${bubbleClass}`}
                          title={`Set ${idx + 1}: ${reps}/${ex.reps} reps`}
                        >
                          {reps}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
