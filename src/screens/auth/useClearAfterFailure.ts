import { useEffect, useRef } from 'react';
import { isConnectionError, type AuthError } from './authErrors';

/**
 * Efface un mot de passe ou un code refusé. Après une coupure du réseau, la saisie reste :
 * il suffit d'appuyer de nouveau. Après une réussite, l'écran disparaît avec elle.
 */
export function useClearAfterFailure(
  submitting: boolean,
  error: AuthError | undefined,
  clear: () => void,
): void {
  const wasSubmitting = useRef(false);
  useEffect(() => {
    if (wasSubmitting.current && !submitting && error && !isConnectionError(error)) clear();
    wasSubmitting.current = submitting;
  }, [submitting, error, clear]);
}
