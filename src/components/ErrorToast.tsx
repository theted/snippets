import { useState } from 'react';
import { GlassButton, GlassToast } from 'glass-design-system';
import useLastValue from '../hooks/useLastValue';
import Icon from './Icon';

const DURATION_MS = 5000;

type Props = {
  /** What went wrong. Nothing shows while it is null. */
  message: string | null;
  /** The toast hides itself. This is for forgetting the error behind it. */
  onDismiss?: () => void;
};

const ErrorToast = ({ message, onDismiss }: Props) => {
  const [dismissed, setDismissed] = useState<string | null>(null);
  const shown = useLastValue(message);
  // The same words about a later failure are news again.
  if (message === null && dismissed !== null) setDismissed(null);
  if (shown === null) return null;

  const dismiss = () => {
    setDismissed(shown);
    onDismiss?.();
  };

  return (
    <GlassToast
      tone="error"
      open={message !== null && message !== dismissed}
      onClose={dismiss}
      duration={DURATION_MS}
      action={(
        <GlassButton size="xs" variant="ghost" onClick={dismiss} aria-label="Dismiss">
          <Icon name="close" />
        </GlassButton>
      )}
    >
      {shown}
    </GlassToast>
  );
};

export default ErrorToast;
