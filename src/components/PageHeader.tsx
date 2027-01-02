import type { ReactNode } from 'react';
import Kicker from './Kicker';

type Props = {
  kicker: string;
  title: string;
  /** A line under the title. */
  children?: ReactNode;
};

const PageHeader = ({ kicker, title, children }: Props) => (
  <header className="mt-12 md:mt-16">
    <Kicker>{kicker}</Kicker>
    <h1 className="mt-3 font-[var(--font-display)] text-5xl font-[250] tracking-[-0.06em] text-[var(--color-text)] md:text-6xl lg:text-7xl">
      {title}
    </h1>
    {children && <p className="mt-3 text-sm text-[var(--color-text-muted)]">{children}</p>}
  </header>
);

export default PageHeader;
