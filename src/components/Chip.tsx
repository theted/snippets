import type { ReactNode } from 'react';

const CLASSES = 'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-fill)] px-2.5 py-1 text-[0.8125rem] font-medium text-[var(--color-text-muted)]';

const INTERACTIVE = 'cursor-pointer transition-colors duration-200 hover:border-[var(--color-line-strong)] hover:bg-[var(--color-fill-hover)] hover:text-[var(--color-text)]';

type Props = {
  /** With a handler the chip is a button, without one a plain badge. */
  onClick?: () => void;
  title?: string;
  children: ReactNode;
};

/** The language badge. */
const Chip = ({ onClick, title, children }: Props) => {
  if (!onClick) return <span className={CLASSES} title={title}>{children}</span>;

  return (
    <button type="button" className={`${CLASSES} ${INTERACTIVE}`} onClick={onClick} title={title}>
      {children}
    </button>
  );
};

export default Chip;
