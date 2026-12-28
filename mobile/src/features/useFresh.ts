import { useState } from 'react';

/** A new number each time a form opens. As its key it makes the form new, so nothing is left from last time. */
export function useFresh(open: boolean): number {
  const [opened, setOpened] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpened(opened + 1);
  }
  return opened;
}
