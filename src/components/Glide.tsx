import { Component, createRef, type ReactNode } from 'react';
import { reducedMotion } from '../utils/motion';

const DURATION_MS = 260;
const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

type Props = {
  /** Changes when the items or their arrangement do: only then is anything measured. */
  watch: string;
  children: ReactNode;
};

/** Where each item in view is, by its `data-glide` key. Items out of view are left alone. */
const positionsInView = (root: Element) => {
  const inView = new Map<HTMLElement, DOMRect>();
  root.querySelectorAll<HTMLElement>('[data-glide]').forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < window.innerHeight) inView.set(element, rect);
  });
  return inView;
};

/** Where the items were, by key, in a list that is being swapped for another page's. */
type Positions = Map<string, DOMRect>;

const positionsByKey = (root: Element): Positions => (
  new Map(Array.from(positionsInView(root), ([element, rect]) => [element.dataset.glide!, rect]))
);

// Choosing a language is another route, so one list unmounts as the next one mounts.
let handover: Positions | null = null;

/**
 * When the list is filtered, rearranged or extended, what stays glides to its new place
 * and what is new fades in. A class, because only `getSnapshotBeforeUpdate` can see the
 * old places at the right moment.
 */
class Glide extends Component<Props> {
  private root = createRef<HTMLDivElement>();

  private frame = 0;

  componentDidMount() {
    if (handover) this.schedule(handover);
  }

  getSnapshotBeforeUpdate({ watch }: Props) {
    const { watch: next } = this.props;
    const root = this.root.current;
    if (watch === next || !root) return null;

    // Where they are now, part of the way through a glide included.
    return positionsByKey(root);
  }

  componentDidUpdate(_props: Props, _state: unknown, before: Positions | null) {
    if (before) this.schedule(before);
  }

  componentWillUnmount() {
    cancelAnimationFrame(this.frame);
    if (!this.root.current) return;

    handover = positionsByKey(this.root.current);
    setTimeout(() => { handover = null; });
  }

  private schedule(before: Positions) {
    // With nothing in view before, there is nothing to explain: the first page just appears.
    if (before.size === 0 || reducedMotion()) return;

    cancelAnimationFrame(this.frame);
    // The next frame, when layouts that measure their cards have placed them.
    this.frame = requestAnimationFrame(() => this.play(before));
  }

  private play(before: Positions) {
    const root = this.root.current;
    if (!root?.animate) return;

    root.querySelectorAll('[data-glide]').forEach((element) => {
      element.getAnimations().filter(({ id }) => id === 'glide').forEach((animation) => animation.cancel());
    });

    positionsInView(root).forEach((now, element) => {
      const was = before.get(element.dataset.glide!);
      const x = was ? was.left - now.left : 0;
      const y = was ? was.top - now.top : 12;
      if (was && Math.abs(x) < 1 && Math.abs(y) < 1) return;

      element.animate(
        [{ transform: `translate(${x}px, ${y}px)`, ...(!was && { opacity: 0 }) }, { transform: 'none' }],
        { id: 'glide', duration: DURATION_MS, easing: EASING },
      );
    });
  }

  render() {
    const { children } = this.props;
    return <div ref={this.root} className="glide">{children}</div>;
  }
}

export default Glide;
