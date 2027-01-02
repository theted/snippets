import { useState } from 'react';

/** The value, or the last one there was: what a dialog or toast shows while it closes. */
const useLastValue = <T>(value: T | null | undefined): T | null => {
  const [last, setLast] = useState(value ?? null);
  if (value !== null && value !== undefined && value !== last) setLast(value);
  return value ?? last;
};

export default useLastValue;
