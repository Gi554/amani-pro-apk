const batch = 40;

// Preserve the first visible batch on arrival of new messages.
// If the anchor expires, fall back to the previous depth, never stale content.
export function historyWindow<T extends { id: string }>(
  messages: readonly T[],
  anchor?: { id: string; depth: number },
) {
  const index = anchor ? messages.findIndex(message => message.id === anchor.id) : -1;
  const start = index >= 0 ? index : Math.max(0, messages.length - (anchor?.depth ?? batch));
  const previous = Math.max(0, start - batch);
  const at = (position: number) => {
    const first = messages[position];
    return first && { id: first.id, depth: messages.length - position };
  };
  return {
    visible: messages.slice(start),
    first: at(start),
    earlier: start > 0 ? at(previous) : undefined,
  };
}
