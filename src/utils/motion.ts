export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Runs an animation and resolves when it is over: at once where there is nothing to animate,
 * or the visitor asked for less movement. An interrupted one resolves too.
 */
export const play = async (
  element: Element | null | undefined,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
) => {
  if (!element?.animate || reducedMotion()) return;
  await element.animate(keyframes, options).finished.catch(() => {});
};
