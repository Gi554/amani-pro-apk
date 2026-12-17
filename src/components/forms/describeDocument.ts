const kinds: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/msword': 'Word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'text/plain': 'Texte',
};

/** « PDF, 2,4 Mo ». */
export function describeDocument(type: string, size: number): string {
  const kind = kinds[type] ?? (type.startsWith('image/') ? 'Image' : 'Document');
  const megabytes = size / (1024 * 1024);
  const weight =
    megabytes >= 0.1
      ? `${megabytes.toFixed(1).replace('.', ',')} Mo`
      : `${Math.max(1, Math.round(size / 1024))} Ko`;
  return `${kind}, ${weight}`;
}
