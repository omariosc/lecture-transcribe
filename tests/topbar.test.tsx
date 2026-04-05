import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TopBar } from '../src/components/TopBar';

vi.mock('lucide-react', () => ({
  Moon: (props: any) => <svg data-testid="moon-icon" {...props} />,
  Settings: (props: any) => <svg data-testid="settings-icon" {...props} />,
  Keyboard: (props: any) => <svg data-testid="keyboard-icon" {...props} />,
}));

describe('TopBar', () => {
  const defaultProps = {
    theme: 'dark' as const,
    onToggleTheme: () => {},
    onOpenPreferences: () => {},
    onToggleKeyboard: () => {},
  };

  it('renders the Durūs logo', () => {
    render(<TopBar {...defaultProps} />);
    expect(screen.getByText('Durūs')).toBeInTheDocument();
  });

  it('renders theme, preferences, and keyboard buttons', () => {
    render(<TopBar {...defaultProps} />);
    expect(screen.getByTitle('Toggle theme')).toBeInTheDocument();
    expect(screen.getByText('Preferences')).toBeInTheDocument();
    expect(screen.getByText('Arabic Keyboard')).toBeInTheDocument();
  });

  it('calls onToggleTheme when theme button is clicked', async () => {
    const user = userEvent.setup();
    const onToggleTheme = vi.fn();
    render(<TopBar {...defaultProps} onToggleTheme={onToggleTheme} />);
    await user.click(screen.getByTitle('Toggle theme'));
    expect(onToggleTheme).toHaveBeenCalledOnce();
  });

  it('calls onOpenPreferences when preferences button is clicked', async () => {
    const user = userEvent.setup();
    const onOpenPreferences = vi.fn();
    render(<TopBar {...defaultProps} onOpenPreferences={onOpenPreferences} />);
    await user.click(screen.getByText('Preferences'));
    expect(onOpenPreferences).toHaveBeenCalledOnce();
  });

  it('calls onToggleKeyboard when keyboard button is clicked', async () => {
    const user = userEvent.setup();
    const onToggleKeyboard = vi.fn();
    render(<TopBar {...defaultProps} onToggleKeyboard={onToggleKeyboard} />);
    await user.click(screen.getByText('Arabic Keyboard'));
    expect(onToggleKeyboard).toHaveBeenCalledOnce();
  });
});
