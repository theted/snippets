import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const PIXEL = 'https://visits.sundbergsolutions.se/v.gif?s=snippets';

// Counts a view on the shared visit counter (theted/tracking-pixel) for each route. Only the first
// view sends document.referrer: it stays the same through client-side navigation, so sending it
// again would count one referral per page. Each view has its own number (n), because Chromium
// fetches an image URL only once per page; the counter ignores it. Views count only on
// snippets.sundbergsolutions.se.
const useVisitCounter = () => {
  const { pathname } = useLocation();
  const views = useRef(0);

  useEffect(() => {
    views.current += 1;
    const referrer = views.current === 1 ? `&r=${encodeURIComponent(document.referrer)}` : '';
    new Image().src = `${PIXEL}${referrer}&n=${views.current}`;
  }, [pathname]);
};

export default useVisitCounter;
