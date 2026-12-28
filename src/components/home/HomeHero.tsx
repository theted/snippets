import { useMemo, type ReactNode } from 'react';
import { GlassPanel } from 'glass-design-system';
import { useFacets, useSnippets } from '../../hooks/react-query';
import { formatCountLabel } from '../../utils/formatters';
import CodeBackdrop from './CodeBackdrop';

type Props = {
  action: ReactNode;
};

/** A short masthead: search and the snippets themselves belong on the first screen. */
const HomeHero = ({ action }: Props) => {
  const { data } = useSnippets({});
  const { data: facets } = useFacets();
  // The first page fills the backdrop, whatever else has loaded.
  const firstPage = data?.pages[0];
  const backdrop = useMemo(() => firstPage?.snippets ?? [], [firstPage]);

  return (
    <section className="home-hero" aria-labelledby="home-title">
      <CodeBackdrop snippets={backdrop} />

      <GlassPanel padding="none" intensity="medium" reveal className="rounded-[2rem] home-hero__pane">
        <div className="relative z-10 home-hero__row">
          <div>
            <h1 id="home-title" className="home-hero__title">Snippets</h1>
            <p className="home-hero__lede">
              A personal archive of code worth keeping.
              {facets && facets.total > 0 && (
                <span className="home-hero__count">
                  {' '}
                  {formatCountLabel(facets.total, 'snippet')} in {formatCountLabel(facets.languages.length, 'language')}.
                </span>
              )}
            </p>
          </div>
          <div>{action}</div>
        </div>
      </GlassPanel>
    </section>
  );
};

export default HomeHero;
