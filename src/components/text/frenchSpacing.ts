const NBSP = ' ';

/**
 * Pose les espaces insécables du français, pour ne jamais isoler un « ? » en début de ligne
 * ni couper « 14 h 30 » ou « 10 000 F CFA ». Seules des espaces existantes sont remplacées.
 */
export function frenchSpacing(text: string): string {
  return text
    .replace(/ (?=[?!:;»%])/g, NBSP)
    .replace(/« /g, `«${NBSP}`)
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NBSP}`)
    .replace(/(^|\d) ?F CFA/g, (match) => match.replace(/ /g, NBSP))
    .replace(/(\d) (?=(?:h|min|s|sur|F)\b)/g, `$1${NBSP}`)
    .replace(/(\d (?:h|sur)) (?=\d)/g, `$1${NBSP}`);
}
