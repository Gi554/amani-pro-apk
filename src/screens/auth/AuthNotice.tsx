import { Notice } from '../../components';
import { authErrorMessage, isConnectionError, type AuthError } from './authErrors';

export interface AuthNoticeProps {
  error?: AuthError;
  /** Erreurs déjà affichées sous un champ. */
  except?: readonly AuthError[];
}

export function AuthNotice({ error, except = [] }: AuthNoticeProps) {
  if (!error || except.includes(error)) return null;
  return (
    <Notice
      title={isConnectionError(error) ? 'Connexion indisponible' : undefined}
      message={authErrorMessage(error)}
    />
  );
}
