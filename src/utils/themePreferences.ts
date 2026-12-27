import { DEFAULT_THEME, THEMES } from '../config';
import type { ThemeContextValue } from '../contexts/themeContext';

export type ThemePreferences = Pick<
  ThemeContextValue,
  'showLineNumbers' | 'wrapLines' | 'theme' | 'autoSize' | 'showBackground'
>;

type ThemePreferenceKey = keyof ThemePreferences;

const STORAGE_KEYS: Record<ThemePreferenceKey, string> = {
  showLineNumbers: 'showLineNumbers',
  wrapLines: 'wrapLines',
  theme: 'theme',
  autoSize: 'autoSize',
  showBackground: 'showBackground',
};

/** `fallback` applies until the visitor has made a choice. */
const readBooleanPreference = (key: string, fallback = false) => {
  const stored = window.localStorage.getItem(key);
  return stored === null ? fallback : stored === 'true';
};

// Sideways scrolling is awkward on a phone, so long lines wrap there by default.
const isNarrowScreen = () => window.matchMedia?.('(max-width: 767px)').matches ?? false;

export const getDefaultThemePreferences = (): ThemePreferences => ({
  theme: window.localStorage.getItem(STORAGE_KEYS.theme) ?? DEFAULT_THEME,
  showLineNumbers: readBooleanPreference(STORAGE_KEYS.showLineNumbers, true),
  wrapLines: readBooleanPreference(STORAGE_KEYS.wrapLines, isNarrowScreen()),
  autoSize: readBooleanPreference(STORAGE_KEYS.autoSize),
  showBackground: readBooleanPreference(STORAGE_KEYS.showBackground),
});

export const persistThemePreference = <K extends ThemePreferenceKey>(
  key: K,
  value: ThemePreferences[K],
) => {
  window.localStorage.setItem(STORAGE_KEYS[key], String(value));
};

export const consumeHomeRestoreFlag = () => {
  const flag = window.sessionStorage.getItem('homeRestore');

  if (flag) {
    window.sessionStorage.removeItem('homeRestore');
  }

  return Boolean(flag);
};

export const cycleTheme = (currentTheme: string, direction: 'next' | 'prev') => {
  const currentIndex = THEMES.indexOf(currentTheme);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  const step = direction === 'next' ? 1 : -1;

  return THEMES[(safeIndex + step + THEMES.length) % THEMES.length];
};
