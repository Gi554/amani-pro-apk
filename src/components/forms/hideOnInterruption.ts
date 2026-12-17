type Lifecycle = {
  readonly currentState: string | null | undefined;
  addEventListener: (event: 'change' | 'blur', listener: () => void) => { remove(): void };
};

/**
 * Masque une saisie secrète dès que l'application passe en arrière-plan.
 * `blur` couvre le volet de notifications d'Android, qui ne change pas l'état de l'application.
 */
export function hideOnInterruption(app: Lifecycle, hide: () => void) {
  const change = app.addEventListener('change', hide);
  const blur = app.addEventListener('blur', hide);
  if (app.currentState !== 'active') hide();
  return () => {
    change.remove();
    blur.remove();
  };
}
