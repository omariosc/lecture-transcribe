import type { TranscriptionProgress } from '../types';

interface ProgressBarProps {
  readonly progress: TranscriptionProgress;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// Injected once into the page so we can use a keyframe animation without a CSS file
let pulseCssInjected = false;
function injectPulseCss() {
  if (pulseCssInjected || typeof document === 'undefined') return;
  pulseCssInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    @keyframes progress-pulse {
      0%   { opacity: 1; }
      50%  { opacity: 0.35; }
      100% { opacity: 1; }
    }
    .progress-pulse {
      animation: progress-pulse 1.2s ease-in-out infinite;
    }
  `;
  document.head.appendChild(style);
}

export function ProgressBar({ progress }: ProgressBarProps) {
  const { percent, message, estimatedRemaining, status } = progress;

  injectPulseCss();

  const isIndeterminate = status === 'downloading' && percent === 0;

  const rightLabel = estimatedRemaining !== null
    ? `${percent}% — ~${formatTime(estimatedRemaining)} remaining`
    : `${percent}%`;

  return (
    <div style={{
      background: 'var(--bg-panel)',
      padding: '10px 20px',
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: 13,
        color: 'var(--text-secondary)',
      }}>
        <span>{message}</span>
        {!isIndeterminate && <span>{rightLabel}</span>}
      </div>
      <div style={{
        background: 'var(--border)',
        borderRadius: 3,
        height: 6,
        overflow: 'hidden',
      }}>
        <div
          data-testid="progress-fill"
          className={isIndeterminate ? 'progress-pulse' : undefined}
          style={{
            width: isIndeterminate ? '100%' : `${percent}%`,
            height: '100%',
            background: 'var(--accent)',
            borderRadius: 3,
            transition: isIndeterminate ? 'none' : 'width 0.3s ease',
          }}
        />
      </div>
    </div>
  );
}
