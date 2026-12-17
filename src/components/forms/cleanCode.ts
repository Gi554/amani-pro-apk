/** Garde les chiffres d'un code tapé ou collé, par exemple « 123 456 ». */
export const cleanCode = (text: string, length: number): string =>
  text.replace(/\D/g, '').slice(0, length);
