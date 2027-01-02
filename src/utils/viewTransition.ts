import { reducedMotion } from './motion';

/** The name the card being opened or closed goes by on both pages. */
const CARD = 'snippet-card';
/** A page that has not rendered by now appears without the rest of the animation. */
const PATIENCE_MS = 400;

let onRendered: (() => void) | null = null;

/** Whether the page now rendering is being brought in by a card. */
export const isNavigatingWithCard = () => onRendered !== null;

/** Called once the page for a new address is in the document. */
export const routeRendered = () => onRendered?.();

const nameCard = (card: HTMLElement | null | undefined, name: string) => {
  card?.style.setProperty('view-transition-name', name);
};

type Options = {
  /** The card on the page being left. */
  from?: HTMLElement | null;
  /** The card on the page arrived at, when its stylesheet does not name it already. */
  to?: () => HTMLElement | null | undefined;
};

/**
 * Navigates so that a snippet's card grows into its page, or shrinks back into the list.
 * Where view transitions are missing, or unwanted, it just navigates.
 */
export const navigateWithCard = (navigate: () => void, { from, to }: Options) => {
  if (!document.startViewTransition || reducedMotion()) {
    navigate();
    return;
  }

  nameCard(from, CARD);
  const transition = document.startViewTransition(async () => {
    nameCard(from, '');
    const rendered = new Promise<void>((resolve) => {
      onRendered = resolve;
      setTimeout(resolve, PATIENCE_MS);
    });
    navigate();
    await rendered;
    onRendered = null;

    const card = to?.();
    const box = card?.getBoundingClientRect();
    if (box && box.bottom > 0 && box.top < window.innerHeight) nameCard(card, CARD);
  });

  // A second click cuts the first transition short, which rejects its promises.
  const done = () => nameCard(to?.(), '');
  transition.ready.catch(() => {});
  transition.finished.then(done, done);
};
