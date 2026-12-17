import { useEffect, useState } from 'react';
import { historyWindow } from './historyWindow';

// Both conversation screens are mounted with a separate key per thread.
export function useHistoryWindow<T extends { id: string }>(
  messages: readonly T[],
  atEnd: { current: boolean },
) {
  const [anchor, setAnchor] = useState<{ id: string; depth: number }>();
  const { visible, first, earlier } = historyWindow(messages, anchor);
  useEffect(() => {
    if (first && first.id !== anchor?.id) setAnchor(first);
  }, [first?.id, anchor?.id]);

  function showEarlier() {
    if (!earlier) return;
    atEnd.current = false;
    setAnchor(earlier);
  }
  return { visible, showEarlier: earlier ? showEarlier : undefined };
}
