/** « Baobab 12 » donne B12, « Nuit claire » donne NC. */
export function initials(pseudonym: string): string {
  const words = pseudonym.trim().split(/[\s_-]+/).filter(Boolean);
  const first = words[0];
  if (!first) return '';
  const letter = (word: string) => (Array.from(word)[0] ?? '').toLocaleUpperCase('fr');
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  if (!last) return letter(first);
  return letter(first) + (/^\d+$/.test(last) ? last.slice(0, 2) : letter(last));
}
