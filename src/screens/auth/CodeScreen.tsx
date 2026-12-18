import { useCallback, useState } from 'react';
import { Button, CodeField, DeskPage, Notice, ProText, TextLink, useBack } from '../../components';
import { AuthNotice } from './AuthNotice';
import { authErrorMessage, type AuthError } from './authErrors';
import { useClearAfterFailure } from './useClearAfterFailure';
import { isCode } from './validation';

export interface CodeScreenProps {
  /** Seconde étape de la connexion, ou première activation du compte. */
  purpose: 'LOGIN_2FA' | 'ACCOUNT_VERIFICATION';
  submitting?: boolean;
  error?: AuthError;
  /** Le dossier est parti, mais la réponse du serveur n'est jamais arrivée. */
  uncertain?: boolean;
  onSubmit: (code: string) => void;
  /** Sans cette action, « Renvoyer le code » n'apparaît pas. */
  onResend?: () => void;
  resending?: boolean;
  resent?: boolean;
  /** Revient à la connexion. */
  onRestart: () => void;
}

export function CodeScreen({
  purpose,
  submitting = false,
  error,
  uncertain = false,
  onSubmit,
  onResend,
  resending = false,
  resent = false,
  onRestart,
}: CodeScreenProps) {
  const [code, setCode] = useState('');
  const [checked, setChecked] = useState(false);
  const busy = submitting || resending;
  useClearAfterFailure(
    submitting,
    error,
    useCallback(() => {
      setCode('');
      setChecked(false);
    }, []),
  );

  function submit(value: string) {
    if (busy) return;
    setChecked(true);
    if (isCode(value)) onSubmit(value);
  }

  const fieldError =
    checked && !isCode(code)
      ? 'Saisissez les 6 chiffres du code.'
      : error === 'code' && !code
        ? authErrorMessage('code')
        : undefined;

  // Le bouton retour d'Android suit la flèche, sinon il fermerait l'application.
  const back = useCallback(() => {
    if (!busy) onRestart();
  }, [busy, onRestart]);
  useBack(back);

  return (
    <DeskPage scene="code" onBack={onRestart} backDisabled={busy}>
      <ProText variant="title">
        {purpose === 'LOGIN_2FA' ? 'Confirmez la connexion' : 'Activez votre compte'}
      </ProText>
      {uncertain ? (
        <Notice
          title="Envoi non confirmé"
          message="Votre dossier est peut-être arrivé. Regardez vos e-mails avant d’en déposer un autre. Sans code, essayez de vous connecter."
        />
      ) : null}
      <CodeField
        label="Code à 6 chiffres"
        value={code}
        onChange={setCode}
        onComplete={submit}
        hint="Reçu par e-mail. Pensez aux courriers indésirables."
        error={fieldError}
        disabled={busy}
        autoFocus={!uncertain}
      />
      <AuthNotice error={error} except={['code']} />
      {resent && !error ? <Notice icon="check" message="Un nouveau code a été envoyé." /> : null}
      <Button
        label={submitting ? 'Vérification en cours' : 'Valider'}
        loading={submitting}
        disabled={resending}
        onPress={() => submit(code)}
      />
      {onResend ? (
        <TextLink
          label={resending ? 'Envoi en cours' : 'Renvoyer le code'}
          align="center"
          disabled={busy}
          onPress={onResend}
        />
      ) : null}
      <TextLink
        label="Recommencer la connexion"
        align="center"
        disabled={busy}
        onPress={onRestart}
      />
    </DeskPage>
  );
}
