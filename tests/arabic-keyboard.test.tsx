import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArabicKeyboard } from '../src/components/ArabicKeyboard';

vi.mock('lucide-react', () => ({
  GripHorizontal: (props: any) => <svg data-testid="grip-icon" {...props} />,
  X: (props: any) => <svg data-testid="x-icon" {...props} />,
}));

const defaultProps = {
  position: { x: 100, y: 100 },
  onPositionChange: vi.fn(),
  onClose: vi.fn(),
  onKeyPress: vi.fn(),
};

describe('ArabicKeyboard', () => {
  it('renders two tabs: Letters, Honorifics', () => {
    render(<ArabicKeyboard {...defaultProps} />);
    expect(screen.getByRole('tab', { name: /letters/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /honorifics/i })).toBeInTheDocument();
  });

  it('shows Letters tab content by default', () => {
    render(<ArabicKeyboard {...defaultProps} />);
    // Should show Arabic letters from row 1
    expect(screen.getByRole('button', { name: 'ض' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ص' })).toBeInTheDocument();
  });

  it('renders Arabic letters from all rows', () => {
    render(<ArabicKeyboard {...defaultProps} />);
    expect(screen.getByRole('button', { name: 'ب' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'و' })).toBeInTheDocument();
  });

  it('shows harakat section with letters by default', () => {
    render(<ArabicKeyboard {...defaultProps} />);
    expect(screen.getByText('shadda')).toBeInTheDocument();
  });

  it('switching to Honorifics tab shows Honorifics content', async () => {
    const user = userEvent.setup();
    render(<ArabicKeyboard {...defaultProps} />);
    await user.click(screen.getByRole('tab', { name: /honorifics/i }));
    // Should show ﷺ
    expect(screen.getByText('ﷺ')).toBeInTheDocument();
  });

  it('clicking a letter key calls onKeyPress with that letter', async () => {
    const user = userEvent.setup();
    const onKeyPress = vi.fn();
    render(<ArabicKeyboard {...defaultProps} onKeyPress={onKeyPress} />);
    await user.click(screen.getByRole('button', { name: 'ض' }));
    expect(onKeyPress).toHaveBeenCalledWith('ض');
  });

  it('clicking a harakat key calls onKeyPress with the diacritic', async () => {
    const user = userEvent.setup();
    const onKeyPress = vi.fn();
    render(<ArabicKeyboard {...defaultProps} onKeyPress={onKeyPress} />);
    const shaddaBtn = screen.getByTitle('shadda');
    await user.click(shaddaBtn);
    expect(onKeyPress).toHaveBeenCalledWith('\u0651');
  });

  it('clicking close button calls onClose', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<ArabicKeyboard {...defaultProps} onClose={onClose} />);
    await user.click(screen.getByTitle('Close keyboard'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders grip handle icon', () => {
    render(<ArabicKeyboard {...defaultProps} />);
    expect(screen.getByTestId('grip-icon')).toBeInTheDocument();
  });

  it('renders with default position when position is null', () => {
    render(<ArabicKeyboard {...defaultProps} position={null} />);
    expect(screen.getByText('Letters')).toBeInTheDocument();
  });
});
