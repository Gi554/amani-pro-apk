/** Contrôles faits avant l'envoi. Le serveur garde le dernier mot. */
export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const isCode = (value: string): boolean => /^\d{6}$/.test(value);

export const isNewPassword = (value: string): boolean =>
  value.trim() === value && Array.from(value).length >= 8;
