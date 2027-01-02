import type { ReactNode } from 'react';
import { GlassPanel } from 'glass-design-system';
import useEscapeToHome from '../hooks/useEscapeToHome';
import BackToArchive from './BackToArchive';
import Kicker from './Kicker';

type Props = {
  kicker: ReactNode;
  title: string;
  intro: string;
  children: ReactNode;
};

/** A page of reading matter: one pane of glass, and Escape leads back. */
const ReferenceSheet = ({
  kicker, title, intro, children,
}: Props) => {
  useEscapeToHome();

  return (
    <div className="App">
      <div className="relative z-1 mx-auto w-full max-w-[72rem] px-[clamp(1.25rem,4vw,4rem)] py-[clamp(2rem,5vw,4rem)]">
        <BackToArchive />
        <GlassPanel radius="sheet" padding={1.2} intensity="strong" glow className="snippet-detail-enter mt-6">
          <div className="relative z-10">
            <Kicker className="text-[0.7rem] tracking-[0.38em]">{kicker}</Kicker>
            <h1 className="mt-3 font-[var(--font-display)] text-4xl font-[250] tracking-[-0.06em] text-[var(--color-text)] md:text-5xl [text-shadow:0_1px_0_oklch(1_0_0_/_0.14),0_2px_16px_oklch(0_0_0_/_0.3)]">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--color-text-muted)]">{intro}</p>
            {children}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
};

export default ReferenceSheet;
