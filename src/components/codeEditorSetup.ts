import { EditorView } from '@codemirror/view';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { css } from '@codemirror/lang-css';
import { sql } from '@codemirror/lang-sql';
import { yaml } from '@codemirror/lang-yaml';
import { markdown } from '@codemirror/lang-markdown';
import { php } from '@codemirror/lang-php';
import { StreamLanguage } from '@codemirror/language';
import { go } from '@codemirror/legacy-modes/mode/go';
import { csharp, java, scala } from '@codemirror/legacy-modes/mode/clike';
import { dockerFile } from '@codemirror/legacy-modes/mode/dockerfile';
import { less, sCSS } from '@codemirror/legacy-modes/mode/css';
import { sass } from '@codemirror/legacy-modes/mode/sass';
import { stylus } from '@codemirror/legacy-modes/mode/stylus';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import { ruby } from '@codemirror/legacy-modes/mode/ruby';
import { rust } from '@codemirror/legacy-modes/mode/rust';
import { haskell } from '@codemirror/legacy-modes/mode/haskell';
import { perl } from '@codemirror/legacy-modes/mode/perl';

// ── Language mapping ─────────────────────────────────────────────────────────

export const getLanguageExtension = (language: string) => {
  switch (language) {
    case 'javascript':
      return [javascript({ jsx: true })];
    case 'typescript':
      return [javascript({ typescript: true, jsx: true })];
    case 'python':
      return [python()];
    case 'css':
      return [css()];
    case 'less':
      return [StreamLanguage.define(less)];
    // app uses 'sass' key for both SASS indent syntax and SCSS
    case 'sass':
      return [StreamLanguage.define(sCSS)];
    case 'stylus':
      return [StreamLanguage.define(stylus)];
    case 'sql':
      return [sql()];
    case 'yaml':
      return [yaml()];
    case 'markdown':
      return [markdown()];
    case 'php':
      return [php()];
    case 'go':
      return [StreamLanguage.define(go)];
    case 'csharp':
      return [StreamLanguage.define(csharp)];
    case 'dockerfile':
      return [StreamLanguage.define(dockerFile)];
    case 'bash':
      return [StreamLanguage.define(shell)];
    case 'ruby':
      return [StreamLanguage.define(ruby)];
    case 'rust':
      return [StreamLanguage.define(rust)];
    case 'scala':
      return [StreamLanguage.define(scala)];
    case 'haskell':
      return [StreamLanguage.define(haskell)];
    case 'java':
      return [StreamLanguage.define(java)];
    case 'perl':
      return [StreamLanguage.define(perl)];
    // 'haml', 'plaintext', 'prolog' — no CodeMirror mode, plain text fallback

    default:
      return [];
  }
};

// ── App-shell theme overlay ──────────────────────────────────────────────────
// Applied after oneDark so only structural colours are overridden; all syntax
// token colours stay from oneDark.

export const appOverlay = EditorView.theme({
  // Transparent background — the wrapper <div> provides the gradient + glass
  '&': {
    background: 'transparent !important',
  },
  '&.cm-focused': {
    outline: 'none !important',
  },
  // Gutter (line-numbers column)
  '.cm-gutters': {
    background: 'oklch(0.14 0.016 258 / 0.42) !important',
    borderRight: '1px solid oklch(0.39 0.043 248 / 0.28) !important',
    color: 'oklch(0.48 0.03 255) !important',
  },
  '.cm-activeLineGutter': {
    background: 'oklch(0.22 0.028 254 / 0.6) !important',
    color: 'oklch(0.65 0.04 252) !important',
  },
  // Active line highlight
  '.cm-activeLine': {
    background: 'oklch(0.22 0.028 254 / 0.35) !important',
  },
  // Selection
  '.cm-selectionBackground': {
    background: 'oklch(0.72 0.14 236 / 0.28) !important',
  },
  '&.cm-focused .cm-selectionBackground': {
    background: 'oklch(0.72 0.14 236 / 0.32) !important',
  },
  // Cursor
  '.cm-cursor': {
    borderLeftColor: 'oklch(0.71 0.17 244) !important',
    borderLeftWidth: '2px !important',
  },
  // Matching brackets
  '.cm-matchingBracket': {
    background: 'oklch(0.71 0.17 244 / 0.18) !important',
    outline: '1px solid oklch(0.71 0.17 244 / 0.38) !important',
    borderRadius: '2px',
  },
  // Text / scroller
  '.cm-scroller': {
    fontFamily: 'var(--font-code) !important',
    lineHeight: '1.85 !important',
    scrollbarWidth: 'none',
  },
  '.cm-scroller::-webkit-scrollbar': {
    display: 'none',
  },
  '.cm-content': {
    padding: '1.75rem 0',
  },
  '.cm-lineNumbers .cm-gutterElement': {
    paddingLeft: '1.2rem',
    paddingRight: '1.4rem',
    minWidth: '3.2rem',
  },
  '.cm-line': {
    paddingLeft: '1.5rem',
    paddingRight: '1.5rem',
  },
  // Search match highlight
  '.cm-searchMatch': {
    background: 'oklch(0.8 0.13 88 / 0.22) !important',
    outline: '1px solid oklch(0.8 0.13 88 / 0.4) !important',
    borderRadius: '2px',
  },
  '.cm-searchMatch.cm-searchMatch-selected': {
    background: 'oklch(0.8 0.13 88 / 0.38) !important',
  },
  // Tooltip (autocompletion popup)
  '.cm-tooltip': {
    background: 'var(--color-well)',
    border: '1px solid var(--color-line)',
    borderRadius: '0.9rem',
    backdropFilter: 'blur(16px)',
    boxShadow: '0 12px 40px oklch(0.04 0.01 258 / 0.6)',
    overflow: 'hidden',
  },
  '.cm-tooltip-autocomplete ul li[aria-selected="true"]': {
    background: 'oklch(0.71 0.17 244 / 0.22) !important',
    color: 'var(--color-text) !important',
  },
});
