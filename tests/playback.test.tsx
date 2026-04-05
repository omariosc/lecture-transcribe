import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { render, screen } from '@testing-library/react';
import { useAudioPlayback } from '../src/hooks/useAudioPlayback';

vi.mock('lucide-react', () => ({
  ChevronsLeft: (props: any) => <svg data-testid="chevrons-left" {...props} />,
  ChevronLeft: (props: any) => <svg data-testid="chevron-left" {...props} />,
  Play: (props: any) => <svg data-testid="play-icon" {...props} />,
  Pause: (props: any) => <svg data-testid="pause-icon" {...props} />,
  ChevronRight: (props: any) => <svg data-testid="chevron-right" {...props} />,
  ChevronsRight: (props: any) => <svg data-testid="chevrons-right" {...props} />,
  Volume2: (props: any) => <svg data-testid="volume-icon" {...props} />,
  Repeat: (props: any) => <svg data-testid="repeat-icon" {...props} />,
}));

// Track the most recently created MockAudio instance
let mockAudioInstance: MockAudioImpl;

class MockAudioImpl {
  src: string = '';
  currentTime: number = 0;
  duration: number = 0;
  paused: boolean = true;
  volume: number = 1;
  playbackRate: number = 1;
  private _listeners: Record<string, Array<() => void>> = {};

  constructor(_src?: string) {
    // register this instance so tests can access it
    mockAudioInstance = this;
  }

  play() {
    this.paused = false;
    return Promise.resolve();
  }

  pause() {
    this.paused = true;
  }

  addEventListener(event: string, handler: () => void) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(handler);
  }

  removeEventListener(event: string, handler: () => void) {
    if (this._listeners[event]) {
      this._listeners[event] = this._listeners[event].filter(h => h !== handler);
    }
  }

  _emit(event: string) {
    (this._listeners[event] ?? []).forEach(h => h());
  }
}

beforeEach(() => {
  // Replace the global Audio constructor with our mock class
  vi.stubGlobal('Audio', MockAudioImpl);
});

describe('useAudioPlayback hook', () => {
  it('initialises with isPlaying false', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    expect(result.current.isPlaying).toBe(false);
  });

  it('initialises with currentTime 0', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    expect(result.current.currentTime).toBe(0);
  });

  it('initialises with default volume 1', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    expect(result.current.volume).toBe(1);
  });

  it('initialises with default speed 1', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    expect(result.current.speed).toBe(1);
  });

  it('play() sets isPlaying to true', async () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    await act(async () => {
      await result.current.play();
    });
    expect(result.current.isPlaying).toBe(true);
  });

  it('pause() sets isPlaying to false after play', async () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    await act(async () => {
      await result.current.play();
    });
    act(() => {
      result.current.pause();
    });
    expect(result.current.isPlaying).toBe(false);
  });

  it('toggle() switches play state', async () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    expect(result.current.isPlaying).toBe(false);
    await act(async () => {
      await result.current.toggle();
    });
    expect(result.current.isPlaying).toBe(true);
    await act(async () => {
      await result.current.toggle();
    });
    expect(result.current.isPlaying).toBe(false);
  });

  it('seek() sets currentTime on the audio element', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    act(() => {
      result.current.seek(42);
    });
    expect(mockAudioInstance.currentTime).toBe(42);
  });

  it('stepForward() advances currentTime by given seconds', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    mockAudioInstance.currentTime = 10;
    mockAudioInstance.duration = 100;
    act(() => {
      result.current.stepForward(5);
    });
    expect(mockAudioInstance.currentTime).toBe(15);
  });

  it('stepBackward() rewinds currentTime by given seconds', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    mockAudioInstance.currentTime = 10;
    act(() => {
      result.current.stepBackward(2);
    });
    expect(mockAudioInstance.currentTime).toBe(8);
  });

  it('setVolume() updates volume', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    act(() => {
      result.current.setVolume(0.5);
    });
    expect(result.current.volume).toBe(0.5);
    expect(mockAudioInstance.volume).toBe(0.5);
  });

  it('setSpeed() updates playbackRate', () => {
    const { result } = renderHook(() => useAudioPlayback('/audio/test.mp3'));
    act(() => {
      result.current.setSpeed(1.5);
    });
    expect(result.current.speed).toBe(1.5);
    expect(mockAudioInstance.playbackRate).toBe(1.5);
  });

  it('works with null audioPath', () => {
    const { result } = renderHook(() => useAudioPlayback(null));
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.currentTime).toBe(0);
  });
});

// PlaybackControls component tests — import inside test to allow mock to take effect
describe('PlaybackControls component', () => {
  it('renders play button', async () => {
    const { PlaybackControls } = await import('../src/components/PlaybackControls');
    render(<PlaybackControls audioPath="/audio/test.mp3" />);
    // Play or Pause button should be present
    const playBtn = screen.getByRole('button', { name: /play|pause/i });
    expect(playBtn).toBeInTheDocument();
  });

  it('renders step backward buttons (2s and 5s)', async () => {
    const { PlaybackControls } = await import('../src/components/PlaybackControls');
    render(<PlaybackControls audioPath="/audio/test.mp3" />);
    expect(screen.getByRole('button', { name: /2s back|back 2|step back 2|\u22122s|<2s/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /5s back|back 5|step back 5|\u22125s|<<5s/i })).toBeInTheDocument();
  });

  it('renders step forward buttons (2s and 5s)', async () => {
    const { PlaybackControls } = await import('../src/components/PlaybackControls');
    render(<PlaybackControls audioPath="/audio/test.mp3" />);
    expect(screen.getByRole('button', { name: /2s forward|forward 2|step forward 2|\+2s|2s>/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /5s forward|forward 5|step forward 5|\+5s|5s>>/i })).toBeInTheDocument();
  });

  it('renders time display', async () => {
    const { PlaybackControls } = await import('../src/components/PlaybackControls');
    render(<PlaybackControls audioPath="/audio/test.mp3" />);
    // Should show time like "0:00 / 0:00"
    expect(screen.getByText(/\d+:\d+\s*\/\s*\d+:\d+/)).toBeInTheDocument();
  });

  it('renders volume and speed controls', async () => {
    const { PlaybackControls } = await import('../src/components/PlaybackControls');
    render(<PlaybackControls audioPath="/audio/test.mp3" />);
    // Speed button showing current speed
    expect(screen.getByRole('button', { name: /1x|speed/i })).toBeInTheDocument();
  });
});
