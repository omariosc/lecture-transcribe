import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TimelineEditor } from '../src/components/TimelineEditor';
import type { Segment } from '../src/types';

vi.mock('lucide-react', () => ({
  Scissors: (props: any) => <svg data-testid="scissors-icon" {...props} />,
  Merge: (props: any) => <svg data-testid="merge-icon" {...props} />,
  Undo2: (props: any) => <svg data-testid="undo-icon" {...props} />,
  Clapperboard: (props: any) => <svg data-testid="clapperboard-icon" {...props} />,
}));

const mockSegments: readonly Segment[] = [
  { id: 'seg-1', start: 0, end: 10, arabicText: 'بسم الله', englishText: 'In the name', words: [], quranRef: null, quranConfident: false },
  { id: 'seg-2', start: 10, end: 30, arabicText: 'الرحمن الرحيم', englishText: 'The Most Gracious', words: [], quranRef: null, quranConfident: false },
];

describe('TimelineEditor', () => {
  it('renders title', () => {
    render(<TimelineEditor segments={mockSegments} onGenerateVideo={vi.fn()} />);
    expect(screen.getByText('Timeline Editor')).toBeInTheDocument();
  });

  it('renders Split, Merge, Undo, Generate Video buttons', () => {
    render(<TimelineEditor segments={mockSegments} onGenerateVideo={vi.fn()} />);
    expect(screen.getByRole('button', { name: /split/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /merge/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /undo/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /generate video/i })).toBeInTheDocument();
  });

  it('calls onGenerateVideo when clicked', async () => {
    const user = userEvent.setup();
    const onGen = vi.fn();
    render(<TimelineEditor segments={mockSegments} onGenerateVideo={onGen} />);
    await user.click(screen.getByRole('button', { name: /generate video/i }));
    expect(onGen).toHaveBeenCalledOnce();
  });

  it('renders waveform and playhead', () => {
    render(<TimelineEditor segments={mockSegments} onGenerateVideo={vi.fn()} currentTime={5} duration={60} />);
    expect(screen.getByTestId('waveform')).toBeInTheDocument();
    expect(screen.getByTestId('playhead')).toBeInTheDocument();
  });

  it('renders time markers', () => {
    render(<TimelineEditor segments={mockSegments} onGenerateVideo={vi.fn()} duration={60} />);
    expect(screen.getAllByText(/\d{2}:\d{2}/).length).toBeGreaterThan(1);
  });

  it('renders with empty segments', () => {
    render(<TimelineEditor segments={[]} onGenerateVideo={vi.fn()} />);
    expect(screen.getByText('Timeline Editor')).toBeInTheDocument();
  });
});
