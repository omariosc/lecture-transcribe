import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExportBar } from '../src/components/ExportBar';
import type { Segment } from '../src/types';

vi.mock('lucide-react', () => ({
  Download: (props: any) => <svg data-testid="download-icon" {...props} />,
}));

const mockSegments: readonly Segment[] = [
  {
    id: 'seg-1',
    start: 0,
    end: 5,
    arabicText: 'بسم الله',
    englishText: 'In the name of Allah',
    words: [],
    quranRef: null,
    quranConfident: false,
  },
  {
    id: 'seg-2',
    start: 5,
    end: 10,
    arabicText: 'الرحمن الرحيم',
    englishText: 'The Most Gracious, the Most Merciful',
    words: [],
    quranRef: null,
    quranConfident: false,
  },
];

describe('ExportBar', () => {
  it('renders format pills: TXT, SRT, JSON', () => {
    render(<ExportBar segments={mockSegments} />);
    expect(screen.getByText('TXT')).toBeInTheDocument();
    expect(screen.getByText('SRT')).toBeInTheDocument();
    expect(screen.getByText('JSON')).toBeInTheDocument();
  });

  it('TXT pill is selected by default', () => {
    render(<ExportBar segments={mockSegments} />);
    const txtPill = screen.getByText('TXT');
    expect(txtPill).toBeInTheDocument();
    // TXT pill should have a selected/active visual state (aria-pressed or data attribute)
    const txtButton = txtPill.closest('button') ?? txtPill;
    expect(txtButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('SRT and JSON pills are not selected by default', () => {
    render(<ExportBar segments={mockSegments} />);
    const srtButton = screen.getByText('SRT').closest('button') ?? screen.getByText('SRT');
    const jsonButton = screen.getByText('JSON').closest('button') ?? screen.getByText('JSON');
    expect(srtButton).toHaveAttribute('aria-pressed', 'false');
    expect(jsonButton).toHaveAttribute('aria-pressed', 'false');
  });

  it('clicking a pill selects it', async () => {
    const user = userEvent.setup();
    render(<ExportBar segments={mockSegments} />);
    const srtButton = screen.getByText('SRT').closest('button') as HTMLElement;
    await user.click(srtButton);
    expect(srtButton).toHaveAttribute('aria-pressed', 'true');
    // TXT should now be deselected
    const txtButton = screen.getByText('TXT').closest('button') as HTMLElement;
    expect(txtButton).toHaveAttribute('aria-pressed', 'false');
  });

  it('renders Arabic only export button', () => {
    render(<ExportBar segments={mockSegments} />);
    expect(screen.getByRole('button', { name: /arabic only/i })).toBeInTheDocument();
  });

  it('renders English only export button', () => {
    render(<ExportBar segments={mockSegments} />);
    expect(screen.getByRole('button', { name: /english only/i })).toBeInTheDocument();
  });

  it('renders Both side by side export button', () => {
    render(<ExportBar segments={mockSegments} />);
    expect(screen.getByRole('button', { name: /both/i })).toBeInTheDocument();
  });

  it('clicking Arabic only button triggers POST to /api/export', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(new Blob(['content'], { type: 'text/plain' }), { status: 200 })
    );

    // Mock URL.createObjectURL and revokeObjectURL
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(globalThis.URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(globalThis.URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });

    render(<ExportBar segments={mockSegments} />);
    await user.click(screen.getByRole('button', { name: /arabic only/i }));

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/export',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"mode":"arabic"'),
      })
    );
    fetchSpy.mockRestore();
  });

  it('clicking English only button triggers POST to /api/export with english mode', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(new Blob(['content'], { type: 'text/plain' }), { status: 200 })
    );

    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(globalThis.URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(globalThis.URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });

    render(<ExportBar segments={mockSegments} />);
    await user.click(screen.getByRole('button', { name: /english only/i }));

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/export',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"mode":"english"'),
      })
    );
    fetchSpy.mockRestore();
  });

  it('clicking Both button triggers POST to /api/export with both mode', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(new Blob(['content'], { type: 'text/plain' }), { status: 200 })
    );

    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(globalThis.URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(globalThis.URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });

    render(<ExportBar segments={mockSegments} />);
    await user.click(screen.getByRole('button', { name: /both/i }));

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/export',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"mode":"both"'),
      })
    );
    fetchSpy.mockRestore();
  });

  it('POST request includes the selected format', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(new Blob(['content'], { type: 'text/plain' }), { status: 200 })
    );

    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(globalThis.URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(globalThis.URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });

    render(<ExportBar segments={mockSegments} />);
    // Switch to SRT
    await user.click(screen.getByText('SRT').closest('button') as HTMLElement);
    await user.click(screen.getByRole('button', { name: /arabic only/i }));

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/export',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"format":"srt"'),
      })
    );
    fetchSpy.mockRestore();
  });
});
