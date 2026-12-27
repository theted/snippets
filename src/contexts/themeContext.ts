import React from 'react';
import { DEFAULT_THEME } from '../config';

export type ThemeContextValue = {
  background: string;
  showLineNumbers: boolean;
  setLineNumbers: (nextValue: boolean) => void;
  wrapLines: boolean;
  setWrapLines: (nextValue: boolean) => void;
  theme: string;
  setTheme: (theme: string) => void;
  autoSize: boolean;
  setAutoSize: (v: boolean) => void;
  showBackground: boolean;
  setShowBackground: (v: boolean) => void;
};

const defaults: ThemeContextValue = {
  background: 'oklch(0.18 0.03 258)',
  showLineNumbers: true,
  setLineNumbers: () => {},
  wrapLines: false,
  setWrapLines: () => {},
  theme: DEFAULT_THEME,
  setTheme: () => {},
  autoSize: false,
  setAutoSize: () => {},
  showBackground: true,
  setShowBackground: () => {},
};

export const ThemeContext = React.createContext<ThemeContextValue>(defaults);

export default defaults;
