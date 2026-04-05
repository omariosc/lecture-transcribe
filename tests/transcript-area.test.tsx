import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TranscriptArea } from '../src/components/TranscriptArea';
import type { Segment } from '../src/types';

const segments: readonly Segment[] = [
  {
    id: 'seg-1', start: 0, end: 2.5,
    arabicText: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
    englishText: 'In the Name of Allah, the Most Gracious',
    words: [
      { text: 'بِسْمِ', start: 0, end: 0.3 },
      { text: 'اللَّهِ', start: 0.3, end: 0.6 },
    ],
    quranRef: null, quranConfident: false,
  },
  {
    id: 'seg-2', start: 2.5, end: 5,
    arabicText: 'الحمد لله رب العالمين',
    englishText: 'All praise is due to Allah',
    words: [{ text: 'الحمد', start: 2.5, end: 3 }],
    quranRef: null, quranConfident: false,
  },
];

describe('TranscriptArea', () => {
  const defaultProps = {
    segments,
    activeSegmentId: null as string | null,
    onSegmentClick: vi.fn(),
    arabicFont: "'Scheherazade New', serif",
    arabicFontSize: 20,
    onFontChange: vi.fn(),
    onFontSizeChange: vi.fn(),
    isStreaming: false,
  };

  it('renders Arabic text', () => {
    render(<TranscriptArea {...defaultProps} />);
    expect(screen.getByText(/بِسْمِ/)).toBeInTheDocument();
  });

  it('renders English text', () => {
    render(<TranscriptArea {...defaultProps} />);
    expect(screen.getByText(/In the Name of Allah/)).toBeInTheDocument();
  });

  it('renders timestamps for segments', () => {
    render(<TranscriptArea {...defaultProps} />);
    // Timestamps appear in both columns, so use getAllByText
    expect(screen.getAllByText('0:00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('0:02').length).toBeGreaterThanOrEqual(1);
  });

  it('calls onSegmentClick when Arabic segment is clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<TranscriptArea {...defaultProps} onSegmentClick={onClick} />);
    await user.click(screen.getByText(/الحمد/));
    expect(onClick).toHaveBeenCalledWith('seg-2');
  });

  it('calls onSegmentClick when English segment is clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<TranscriptArea {...defaultProps} onSegmentClick={onClick} />);
    await user.click(screen.getByText(/All praise/));
    expect(onClick).toHaveBeenCalledWith('seg-2');
  });

  it('renders font selector with Scheherazade first', () => {
    render(<TranscriptArea {...defaultProps} />);
    const select = screen.getByDisplayValue('Scheherazade');
    expect(select).toBeInTheDocument();
  });

  it('renders font size controls', () => {
    render(<TranscriptArea {...defaultProps} />);
    expect(screen.getByText('20px')).toBeInTheDocument();
  });
});
