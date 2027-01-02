import React, { useContext, useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { EditorView, keymap } from '@codemirror/view';
import { Prec } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { ThemeContext } from '../contexts/themeContext';
import { appOverlay, getLanguageExtension } from './codeEditorSetup';

// ── Component ────────────────────────────────────────────────────────────────

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  language: string;
  placeholder?: string;
  autoFocus?: boolean;
  minHeight?: string;
  maxHeight?: string;
  height?: string;
  className?: string;
  onSubmit?: () => void;
};

const CodeEditor: React.FC<Props> = ({
  id,
  value,
  onChange,
  language,
  placeholder = 'Paste or type your code here…',
  autoFocus = false,
  minHeight = '30rem',
  maxHeight = '800px',
  height,
  className = '',
  onSubmit,
}) => {
  const { showLineNumbers } = useContext(ThemeContext);
  const langExts = useMemo(() => getLanguageExtension(language), [language]);

  // Prec.highest ensures these run before CodeMirror's built-in keybindings.
  // Ctrl-Enter submits the enclosing form; Escape blurs the editor so the
  // user can Tab to other fields without being trapped.
  const shortcutKeymap = useMemo(() => Prec.highest(keymap.of([
    { key: 'Ctrl-Enter', run: () => { onSubmit?.(); return true; } },
    {
      key: 'Escape',
      run: (view) => {
        view.contentDOM.blur();
        // Move focus to the next focusable element in the enclosing form
        const form = view.dom.closest('form');
        if (form) {
          const focusable = Array.from(
            form.querySelectorAll<HTMLElement>(
              'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])',
            ),
          );
          const editorIdx = focusable.findIndex((el) => view.dom.contains(el));
          const next = focusable[editorIdx + 1];
          next?.focus();
        }
        return true;
      },
    },
  ])), [onSubmit]);

  return (
    <div
      className={`overflow-hidden rounded-[1.5rem] border border-[var(--color-line)] transition-[border-color,box-shadow] duration-300 focus-within:border-[oklch(0.62_0.16_240_/_0.65)] focus-within:[box-shadow:0_0_0_3px_oklch(0.71_0.17_244_/_0.14),inset_0_1px_0_oklch(0.77_0.12_235_/_0.08)]${className ? ` ${className}` : ''}`}
      style={{
        background:
          'linear-gradient(160deg, oklch(0.18 0.022 254 / 0.38), oklch(0.14 0.018 255 / 0.48))',
        backdropFilter: 'blur(24px)',
        boxShadow:
          'inset 0 1px 0 oklch(0.77 0.12 235 / 0.1), 0 16px 48px oklch(0.05 0.015 250 / 0.2)',
        fontSize: '1.05rem',
      }}
    >
      <CodeMirror
        id={id}
        value={value}
        onChange={onChange}
        theme={oneDark}
        extensions={[...langExts, appOverlay, EditorView.lineWrapping, shortcutKeymap]}
        autoFocus={autoFocus}
        height={height}
        minHeight={minHeight}
        maxHeight={maxHeight}
        placeholder={placeholder}
        basicSetup={{
          lineNumbers: showLineNumbers,
          foldGutter: showLineNumbers,
          highlightActiveLine: true,
          highlightSelectionMatches: true,
          autocompletion: true,
          bracketMatching: true,
          closeBrackets: true,
          indentOnInput: true,
          syntaxHighlighting: true,
          tabSize: 2,
          defaultKeymap: true,
          searchKeymap: true,
          historyKeymap: true,
          drawSelection: true,
          dropCursor: true,
        }}
      />
    </div>
  );
};

export default CodeEditor;
