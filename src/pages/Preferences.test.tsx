import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import defaults, { ThemeContext, type ThemeContextValue } from '../contexts/themeContext';
import Preferences from './Preferences';

const openPreferences = (value: Partial<ThemeContextValue> = {}) => {
  render(
    <ThemeContext.Provider value={{ ...defaults, ...value }}>
      <Preferences />
    </ThemeContext.Provider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Preferences' }));
};

test('every setting is a switch named by its title and described by its text', () => {
  openPreferences({ showLineNumbers: true, wrapLines: false });

  expect(screen.getAllByRole('switch')).toHaveLength(4);
  expect(screen.getByRole('switch', { name: 'Show line numbers' })).toBeChecked();

  const wrap = screen.getByRole('switch', { name: 'Wrap long lines' });
  expect(wrap).not.toBeChecked();
  expect(wrap).toHaveAccessibleDescription(/instead of scrolling sideways/);
});

test('a switch hands on the new value', () => {
  const setWrapLines = vi.fn();
  const setAutoSize = vi.fn();
  openPreferences({ wrapLines: false, setWrapLines, autoSize: true, setAutoSize });

  fireEvent.click(screen.getByRole('switch', { name: 'Wrap long lines' }));
  fireEvent.click(screen.getByRole('switch', { name: 'Auto-size code blocks' }));

  expect(setWrapLines).toHaveBeenCalledWith(true);
  expect(setAutoSize).toHaveBeenCalledWith(false);
});
