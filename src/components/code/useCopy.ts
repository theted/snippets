import { useEffect, useRef, useState } from 'react';

export type CopyState = 'idle' | 'copied' | 'failed';

const RESET_MS = 2000;

/** Copies text and reports the outcome for a couple of seconds. */
const useCopy = () => {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (text: string) => {
    let outcome: CopyState = 'copied';

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // No clipboard over plain HTTP, or permission refused.
      outcome = 'failed';
    }

    setState(outcome);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), RESET_MS);
  };

  return { state, copy };
};

export default useCopy;
