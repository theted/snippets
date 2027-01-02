import { useCallback, useEffect, useState } from 'react';
import type { ThemeContextValue } from '../contexts/themeContext';
import {
  cycleTheme, getDefaultThemePreferences, persistThemePreference, type ThemePreferences,
} from '../utils/themePreferences';

const APP_BACKGROUND = 'oklch(0.18 0.03 258)';

/** The visitor's display settings, as the theme context hands them out. Ctrl+[ and ] step through themes. */
const useThemePreferences = (): ThemeContextValue => {
  const [preferences, setPreferences] = useState(getDefaultThemePreferences);

  const set = useCallback(<K extends keyof ThemePreferences>(key: K, value: ThemePreferences[K]) => {
    setPreferences((current) => ({ ...current, [key]: value }));
    persistThemePreference(key, value);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey || (event.key !== ']' && event.key !== '[')) return;

      event.preventDefault();
      set('theme', cycleTheme(preferences.theme, event.key === ']' ? 'next' : 'prev'));
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [preferences.theme, set]);

  return {
    ...preferences,
    background: APP_BACKGROUND,
    setLineNumbers: (value) => set('showLineNumbers', value),
    setWrapLines: (value) => set('wrapLines', value),
    setTheme: (value) => set('theme', value),
    setAutoSize: (value) => set('autoSize', value),
    setShowBackground: (value) => set('showBackground', value),
  };
};

export default useThemePreferences;
