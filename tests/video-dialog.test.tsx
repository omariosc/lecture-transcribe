import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VideoExportDialog } from '../src/components/VideoExportDialog';
import type { Segment } from '../src/types';

vi.mock('lucide-react', () => ({
  Download: (props: any) => <svg data-testid="download-icon" {...props} />,
  Loader2: (props: any) => <svg data-testid="loader-icon" {...props} />,
}));

const mockSegments: readonly Segment[] = [
  {
    id: 'seg-1', start: 0, end: 10,
    arabicText: 'بسم الله الرحمن الرحيم',
    englishText: 'In the name of Allah, the Most Gracious, the Most Merciful',
    words: [], quranRef: null, quranConfident: false,
  },
];

const defaultProps = {
  audioPath: '/tmp/audio.wav',
  segments: mockSegments,
  arabicFont: 'Amiri',
  onClose: vi.fn(),
};

describe('VideoExportDialog', () => {
  it('renders section titles', () => {
    render(<VideoExportDialog {...defaultProps} />);
    expect(screen.getByText('Text Display')).toBeInTheDocument();
    expect(screen.getByText('Video Settings')).toBeInTheDocument();
    expect(screen.getByText('Preview')).toBeInTheDocument();
  });

  it('renders preview with first segment text', () => {
    render(<VideoExportDialog {...defaultProps} />);
    expect(screen.getByTestId('video-preview')).toBeInTheDocument();
    expect(screen.getByText('بسم الله الرحمن الرحيم')).toBeInTheDocument();
  });

  it('renders Generate button', () => {
    render(<VideoExportDialog {...defaultProps} />);
    expect(screen.getByRole('button', { name: /generate/i })).toBeInTheDocument();
  });

  it('close button calls onClose', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<VideoExportDialog {...defaultProps} onClose={onClose} />);
    await user.click(screen.getByText('×'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders preview navigation', () => {
    render(<VideoExportDialog {...defaultProps} />);
    expect(screen.getByText(/Segment 1/)).toBeInTheDocument();
  });

  it('renders with empty segments without crashing', () => {
    render(<VideoExportDialog {...defaultProps} segments={[]} />);
    expect(screen.getByText('No segments to preview')).toBeInTheDocument();
  });

  it('calls generate API on Generate click', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ videoPath: '/tmp/out.mp4' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    );
    render(<VideoExportDialog {...defaultProps} />);
    await user.click(screen.getByRole('button', { name: /generate/i }));
    expect(fetchSpy).toHaveBeenCalledWith('/api/video/generate', expect.objectContaining({ method: 'POST' }));
    fetchSpy.mockRestore();
  });
});
