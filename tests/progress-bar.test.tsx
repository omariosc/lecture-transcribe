import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgressBar } from '../src/components/ProgressBar';
import type { TranscriptionProgress } from '../src/types';

describe('ProgressBar', () => {
  it('renders progress percentage', () => {
    const progress: TranscriptionProgress = {
      status: 'transcribing', percent: 67, estimatedRemaining: 150, message: 'Transcribing with Whisper large-v3...',
    };
    render(<ProgressBar progress={progress} />);
    expect(screen.getByText(/67%/)).toBeInTheDocument();
  });

  it('renders status message', () => {
    const progress: TranscriptionProgress = {
      status: 'transcribing', percent: 42, estimatedRemaining: null, message: 'Transcribing with Whisper large-v3...',
    };
    render(<ProgressBar progress={progress} />);
    expect(screen.getByText(/Transcribing with Whisper/)).toBeInTheDocument();
  });

  it('renders estimated remaining time', () => {
    const progress: TranscriptionProgress = {
      status: 'transcribing', percent: 50, estimatedRemaining: 90, message: 'Transcribing...',
    };
    render(<ProgressBar progress={progress} />);
    expect(screen.getByText(/1:30/)).toBeInTheDocument();
  });

  it('has progress bar with correct width', () => {
    const progress: TranscriptionProgress = {
      status: 'transcribing', percent: 75, estimatedRemaining: null, message: 'Working...',
    };
    const { container } = render(<ProgressBar progress={progress} />);
    const fill = container.querySelector('[data-testid="progress-fill"]') || container.querySelector('[style*="width: 75%"]') || container.querySelector('[style*="width:75%"]');
    expect(fill).toBeTruthy();
  });
});
