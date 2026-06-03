import React from 'react';

interface RestTimerProps {
  timerRemaining: number;
  timerDuration: number;
  timerExerciseName: string;
  onAdjustTimer: (seconds: number) => void;
  onSkipTimer: () => void;
}

export const RestTimer: React.FC<RestTimerProps> = ({
  timerRemaining,
  timerDuration,
  timerExerciseName,
  onAdjustTimer,
  onSkipTimer
}) => {
  // Timer Circle Progress calculations
  const strokeDashOffset = timerDuration > 0
    ? (364.42 - (timerRemaining / timerDuration) * 364.42)
    : 0;

  return (
    <div className="rest-timer-panel glass glow-indigo">
      <div className="timer-info">
        <div className="timer-circle-wrap">
          <svg className="timer-svg" width="130" height="130">
            <circle className="timer-circle-bg" cx="65" cy="65" r="58" />
            <circle
              className="timer-circle-fg"
              cx="65"
              cy="65"
              r="58"
              strokeDasharray="364.42"
              strokeDashoffset={strokeDashOffset}
            />
          </svg>
          <div className="timer-count">
            {Math.floor(timerRemaining / 60)}:{(timerRemaining % 60).toString().padStart(2, '0')}
          </div>
        </div>
        <div className="timer-text">
          <span className="timer-title">Rest Timer</span>
          <span className="timer-subtitle">After {timerExerciseName}</span>
        </div>
      </div>

      <div className="timer-actions">
        <button onClick={() => onAdjustTimer(30)} className="btn-icon-only" title="+30 Seconds">
          +30s
        </button>
        <button onClick={() => onAdjustTimer(-30)} className="btn-icon-only" title="-30 Seconds">
          -30s
        </button>
        <button onClick={onSkipTimer} className="btn btn-secondary" style={{ padding: '8px 12px' }}>
          Skip
        </button>
      </div>
    </div>
  );
};
