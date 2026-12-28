import React, { useContext, useState } from 'react';
import { ThemeContext } from '../contexts/themeContext';
import { THEMES } from '../config';
import Modal from '../components/Modal';
import { GlassPanel, GlassDivider, GlassSelect, GlassButton } from 'glass-design-system';
import Icon from '../components/Icon';
import PreferenceRow from './preferences/PreferenceRow';

type Props = {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const Preferences: React.FC<Props> = ({ size = 'md', className }) => {
  const { showLineNumbers, setLineNumbers, setTheme, theme, autoSize, setAutoSize, showBackground, setShowBackground, wrapLines, setWrapLines } = useContext(ThemeContext);
  const [showPreferences, setShowPreferences] = useState(false);

  const closePreferences = () => setShowPreferences(false);

  if (!showPreferences) {
    return (
      <GlassButton size={size} className={className} onClick={() => setShowPreferences(true)}>
        <Icon name="cog" />
        <span>Preferences</span>
      </GlassButton>
    );
  }

  return (
    <Modal closeModal={closePreferences}>
      <GlassPanel
        radius="sheet"
        padding={1.2}
        intensity="strong"
        glow
        className="w-full"
      >
        {/* Header */}
        <div className="relative z-10 mb-8">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.36em] text-[var(--color-text-subtle)]">
            Settings
          </p>
          <h2 className="mt-2 font-[var(--font-display)] text-4xl font-[250] tracking-[-0.055em] text-[var(--color-text)] md:text-5xl [text-shadow:0_1px_0_oklch(1_0_0_/_0.12),0_2px_16px_oklch(0_0_0_/_0.28)]">
            Preferences
          </h2>
        </div>

        <div className="relative z-10 space-y-4">

          <PreferenceRow
            kicker="Code Display"
            title="Show line numbers"
            name="showLineNumbers"
            checked={showLineNumbers}
            onChange={setLineNumbers}
          >
            Add a quiet line-number gutter for more structure when scanning large snippets.
          </PreferenceRow>

          <PreferenceRow
            kicker="Code Display"
            title="Wrap long lines"
            name="wrapLines"
            checked={wrapLines}
            onChange={setWrapLines}
          >
            Break long lines instead of scrolling sideways. Every snippet also has its own Wrap button.
          </PreferenceRow>

          <PreferenceRow
            kicker="Code Display"
            title="Auto-size code blocks"
            name="autoSize"
            checked={autoSize}
            onChange={setAutoSize}
          >
            Expand code blocks to show all content without scrolling. When off, tall snippets are capped and scroll inline.
          </PreferenceRow>

          <PreferenceRow
            kicker="Appearance"
            title="Background animation"
            name="showBackground"
            checked={showBackground}
            onChange={setShowBackground}
          >
            Layer animated colour orbs over the static background gradient. Disable to keep the quieter, non-moving look.
          </PreferenceRow>

          {/* Theme row */}
          <GlassPanel
            intensity="subtle"
            radius="panel"
            padding="sm"
          >
            <div className="relative z-10">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-[var(--color-text-subtle)]">
                Syntax Theme
              </p>
              <h3 className="mt-2 font-[var(--font-display)] text-xl font-[300] tracking-[-0.04em] text-[var(--color-text)]">
                Code highlighting
              </h3>
              <p className="mt-2 max-w-lg text-sm leading-7 text-[var(--color-text-muted)]">
                Pick the theme that best fits your reading style. Use{' '}
                <kbd>Ctrl</kbd> + <kbd>[</kbd> / <kbd>]</kbd> to cycle without opening this panel.
              </p>
              <div className="mt-5">
                <GlassSelect name="theme" value={theme} onChange={(e) => setTheme(e.target.value)}>
                  {THEMES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </GlassSelect>
              </div>
            </div>
          </GlassPanel>

          <GlassDivider className="my-2" />

          {/* Actions */}
          <div className="relative z-10 flex justify-end pt-2">
            <GlassButton size="lg" onClick={closePreferences}>
              Close
            </GlassButton>
          </div>
        </div>
      </GlassPanel>
    </Modal>
  );
};

export default Preferences;
