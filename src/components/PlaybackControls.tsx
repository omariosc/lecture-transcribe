import { useState, useEffect } from 'react';
import {
  ChevronsLeft,
  ChevronLeft,
  Play,
  Pause,
  ChevronRight,
  ChevronsRight,
  Volume2,
  Repeat,
} from 'lucide-react';
import { useAudioPlayback, SPEED_OPTIONS } from '../hooks/useAudioPlayback';

interface PlaybackControlsProps {
  readonly audioPath: string | null;
  readonly onSeek?: (time: number) => void;
  readonly onTimeUpdate?: (time: number, duration: number) => void;
  readonly seekRef?: React.MutableRefObject<((time: number) => void) | null>;
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) return '0:00';
  const totalSecs = Math.floor(seconds);
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function PlaybackControls({ audioPath, onSeek, onTimeUpdate, seekRef }: PlaybackControlsProps) {
  const {
    isPlaying,
    currentTime,
    duration,
    volume,
    speed,
    toggle,
    seek,
    stepForward,
    stepBackward,
    setVolume,
    setSpeed,
  } = useAudioPlayback(audioPath);

  useEffect(() => {
    onTimeUpdate?.(currentTime, duration);
  }, [currentTime, duration, onTimeUpdate]);

  // Expose seek function to parent via ref
  useEffect(() => {
    if (seekRef) seekRef.current = seek;
    return () => { if (seekRef) seekRef.current = null; };
  }, [seek, seekRef]);

  const [isLooping, setIsLooping] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  const handleSeek = (time: number) => {
    seek(time);
    onSeek?.(time);
  };

  const buttonBase: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderRadius: 6,
  };

  const playButtonStyle: React.CSSProperties = {
    ...buttonBase,
    background: 'var(--accent)',
    color: '#fff',
    borderRadius: '50%',
    width: 40,
    height: 40,
    padding: 0,
  };

  const stepLabelStyle: React.CSSProperties = {
    fontSize: 10,
    color: 'var(--text-secondary)',
    pointerEvents: 'none',
  };

  return (
    <div
      style={{
        background: 'var(--bg-panel)',
        borderTop: '1px solid var(--border)',
        padding: '10px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      {/* Step buttons + Play/Pause */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <button
          aria-label="Step back 5s"
          title="Back 5 seconds"
          style={buttonBase}
          onClick={() => stepBackward(5)}
        >
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ChevronsLeft size={18} />
            <span style={stepLabelStyle}>5s</span>
          </span>
        </button>

        <button
          aria-label="Step back 2s"
          title="Back 2 seconds"
          style={buttonBase}
          onClick={() => stepBackward(2)}
        >
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ChevronLeft size={18} />
            <span style={stepLabelStyle}>2s</span>
          </span>
        </button>

        <button
          aria-label={isPlaying ? 'Pause' : 'Play'}
          style={playButtonStyle}
          onClick={() => toggle()}
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} />}
        </button>

        <button
          aria-label="Step forward 2s"
          title="Forward 2 seconds"
          style={buttonBase}
          onClick={() => stepForward(2)}
        >
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ChevronRight size={18} />
            <span style={stepLabelStyle}>2s</span>
          </span>
        </button>

        <button
          aria-label="Step forward 5s"
          title="Forward 5 seconds"
          style={buttonBase}
          onClick={() => stepForward(5)}
        >
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <ChevronsRight size={18} />
            <span style={stepLabelStyle}>5s</span>
          </span>
        </button>
      </div>

      {/* Time display */}
      <span
        style={{
          fontSize: 13,
          color: 'var(--text-secondary)',
          fontVariantNumeric: 'tabular-nums',
          minWidth: 90,
        }}
      >
        {formatTime(currentTime)} / {formatTime(duration)}
      </span>

      {/* Seek bar */}
      <input
        type="range"
        min={0}
        max={duration || 1}
        step={0.1}
        value={currentTime}
        onChange={(e) => handleSeek(Number(e.target.value))}
        aria-label="Seek"
        style={{ flex: 1, cursor: 'pointer', accentColor: 'var(--accent)' }}
      />

      {/* Right side controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {/* Volume */}
        <button
          aria-label="Volume"
          title="Volume"
          style={{
            ...buttonBase,
            color: volume > 0 ? 'var(--text)' : 'var(--text-secondary)',
          }}
          onClick={() => setVolume(volume > 0 ? 0 : 1)}
        >
          <Volume2 size={18} />
        </button>

        {/* Speed */}
        <div style={{ position: 'relative' }}>
          <button
            aria-label={`Speed: ${speed}x`}
            title="Playback speed"
            style={{
              ...buttonBase,
              fontSize: 12,
              fontWeight: 600,
              padding: '4px 8px',
              border: '1px solid var(--border)',
              background: 'var(--bg-elevated)',
            }}
            onClick={() => setShowSpeedMenu((v) => !v)}
          >
            {speed}x
          </button>
          {showSpeedMenu && (
            <div
              style={{
                position: 'absolute',
                bottom: '100%',
                right: 0,
                background: 'var(--bg-panel)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: 4,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                zIndex: 100,
                minWidth: 60,
              }}
            >
              {SPEED_OPTIONS.map((s) => (
                <button
                  key={s}
                  style={{
                    ...buttonBase,
                    fontSize: 12,
                    fontWeight: s === speed ? 700 : 400,
                    color: s === speed ? 'var(--accent)' : 'var(--text)',
                    padding: '4px 8px',
                    width: '100%',
                    justifyContent: 'center',
                  }}
                  onClick={() => {
                    setSpeed(s);
                    setShowSpeedMenu(false);
                  }}
                >
                  {s}x
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Loop */}
        <button
          aria-label="Loop"
          title="Toggle loop"
          style={{
            ...buttonBase,
            color: isLooping ? 'var(--accent)' : 'var(--text-secondary)',
          }}
          onClick={() => setIsLooping((v) => !v)}
        >
          <Repeat size={18} />
        </button>
      </div>
    </div>
  );
}
