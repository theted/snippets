import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Route, Routes, useLocation, useNavigate, useNavigationType, useParams,
} from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { GlassProvider } from 'glass-design-system';
import './styles/home.css';
import './styles/entrance.css';
import './styles/icons.css';
import './styles/chrome.css';
import './styles/background.css';
import './styles/page-state.css';
import './styles/dialogs.css';
import './styles/transitions.css';
import './styles/code.css';
import './styles/snippet-card.css';
import './styles/tags.css';
import './styles/finder.css';
import './styles/list.css';
import './styles/access.css';
import type { CreateSnippetHandle } from './pages/CreateSnippet';
import SnippetPage from './pages/SnippetPage';
import Docs from './pages/Docs';
import Favorites from './pages/Favorites';
import LanguagePage from './pages/LanguagePage';
import Privacy from './pages/Privacy';
import Stats from './pages/Stats';
import NotFound from './pages/NotFound';
import type { FinderHandle } from './components/Finder';
import BackgroundAnimation from './components/BackgroundAnimation';
import HomePage from './components/HomePage';
import { AuthProvider } from './contexts/authContext';
import { ThemeContext } from './contexts/themeContext';
import { ENVIRONMENT } from './config';
import useScrollMemory from './hooks/useScrollMemory';
import useThemePreferences from './hooks/useThemePreferences';
import useVisitCounter from './hooks/useVisitCounter';
import { createPersistentQueryClient } from './utils/queryPersist';
import { routeRendered } from './utils/viewTransition';
import { consumeHomeRestoreFlag } from './utils/themePreferences';

const queryClient = createPersistentQueryClient();
let appHasNavigated = false;

const SnippetPageRoute = () => {
  const { id } = useParams<{ id: string }>();

  return <SnippetPage key={id} />;
};

const App = () => {
  const theme = useThemePreferences();
  const [homeRestore] = useState(consumeHomeRestoreFlag);
  const createSnippetRef = useRef<CreateSnippetHandle>(null);
  const searchbarRef = useRef<FinderHandle>(null);
  const navigate = useNavigate();
  const navType = useNavigationType();
  useVisitCounter();
  useScrollMemory();
  // After the scroll position is restored: a transition then pictures the page where it will be.
  const { key } = useLocation();
  useLayoutEffect(routeRendered, [key]);

  useEffect(() => {
    appHasNavigated = true;
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey) {
        return;
      }

      switch (event.key) {
        case 'i':
          event.preventDefault();
          createSnippetRef.current?.open();
          break;
        case 'l':
          event.preventDefault();
          searchbarRef.current?.focus();
          break;
        case '/':
          event.preventDefault();
          navigate('/docs');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  const appClassName = `App${
    homeRestore || (navType === 'POP' && appHasNavigated) ? ' app--restore' : ''
  }`;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <GlassProvider>
          <ThemeContext.Provider value={theme}>
            {theme.showBackground && <BackgroundAnimation />}
            <div className={appClassName}>
              <Routes>
                <Route
                  path="/"
                  element={<HomePage createSnippetRef={createSnippetRef} searchbarRef={searchbarRef} />}
                />
                <Route path="/snippets/:id" element={<SnippetPageRoute />} />
                <Route path="/language/:language" element={<LanguagePage searchbarRef={searchbarRef} />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/docs" element={<Docs />} />
                <Route path="/stats" element={<Stats />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </div>
          </ThemeContext.Provider>
        </GlassProvider>
      </AuthProvider>
      {ENVIRONMENT === 'development' && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
};

export default App;
