import { useId, type ReactNode } from 'react';
import { GlassPanel, GlassSwitch } from 'glass-design-system';

type Props = {
  kicker: string;
  title: string;
  /** What the setting does, under its title. */
  children: ReactNode;
  name: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Where the dialog starts. */
  autoFocus?: boolean;
};

/** One setting: what it does on the left, its switch on the right. */
const PreferenceRow = ({ kicker, title, children, name, checked, onChange, autoFocus }: Props) => {
  const id = useId();

  return (
    <GlassPanel
      intensity="subtle"
      radius="panel"
      padding="sm"
      className="flex items-center justify-between gap-6"
    >
      <div className="max-w-lg">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-[var(--color-text-subtle)]">
          {kicker}
        </p>
        <h3 id={`${id}-title`} className="mt-2 font-[var(--font-display)] text-xl font-[300] tracking-[-0.04em] text-[var(--color-text)]">
          {title}
        </h3>
        <p id={`${id}-text`} className="mt-2 text-sm leading-7 text-[var(--color-text-muted)]">
          {children}
        </p>
      </div>
      <GlassSwitch
        name={name}
        checked={checked}
        onChange={onChange}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        data-autofocus={autoFocus || undefined}
      />
    </GlassPanel>
  );
};

export default PreferenceRow;
