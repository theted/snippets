import { useEffect, useRef, type RefObject } from 'react';
import { Link, useParams } from 'react-router-dom';
import Snippets from './Snippets';
import type { FinderHandle } from '../components/Finder';
import { getLanguageLabel } from '../utils/language';

type Props = {
  searchbarRef?: RefObject<FinderHandle | null>;
};

const LanguagePage = ({ searchbarRef }: Props) => {
  const { language = '' } = useParams<{ language: string }>();
  const displayName = getLanguageLabel(language);
  const ownRef = useRef<FinderHandle>(null);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  useEffect(() => {
    document.title = `${displayName} — Snippets`;
    return () => { document.title = 'Snippets'; };
  }, [displayName]);

  return (
    <>
      <div className="app-shell">
        <header className="page-head">
          <h1 className="page-head__title">{displayName}</h1>
          <Link to="/" className="app-footer-link page-head__back">All snippets</Link>
        </header>
        <Snippets searchbarRef={searchbarRef ?? ownRef} initialLanguage={language} />
      </div>
      <footer className="app-footer">
        <p className="app-footer-text">© {new Date().getFullYear()} Snippets</p>
      </footer>
    </>
  );
};

export default LanguagePage;
