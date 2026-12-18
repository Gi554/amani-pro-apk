import { useCallback, useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { Button, CodeField, DeskPage, ProText, TextField, useBack } from '../../components';
import { AuthNotice } from './AuthNotice';
import { authErrorMessage, type AuthError } from './authErrors';
import { useClearAfterFailure } from './useClearAfterFailure';
import { isCode, isNewPassword } from './validation';

export interface ResetPasswordScreenProps {
  submitting?: boolean;
  error?: AuthError;
  onSubmit: (code: string, password: string, confirmation: string) => void;
  /** Retour à la connexion, d'où l'on peut demander un autre code. */
  onBack: () => void;
}

export function ResetPasswordScreen({
  submitting = false,
  error,
  onSubmit,
  onBack,
}: ResetPasswordScreenProps) {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [checked, setChecked] = useState(false);
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmationField = useRef<ComponentRef<typeof TextInput>>(null);
  useClearAfterFailure(
    submitting,
    error,
    useCallback(() => {
      setCode('');
      setPassword('');
      setConfirmation('');
      setChecked(false);
    }, []),
  );

  function submit() {
    if (submitting) return;
    setChecked(true);
    if (isCode(code) && isNewPassword(password) && password === confirmation) {
      onSubmit(code, password, confirmation);
    }
  }

  // L'erreur du serveur disparaît du champ dès que la saisie reprend.
  const codeError =
    checked && !isCode(code)
      ? 'Saisissez les 6 chiffres du code.'
      : error === 'reset-code' && !code
        ? `${authErrorMessage('reset-code')} Vérifiez-le ou demandez-en un autre.`
        : undefined;
  const passwordError =
    (checked && !isNewPassword(password)) || (error === 'password' && !password)
      ? authErrorMessage('password')
      : undefined;
  const confirmationError =
    (checked && !passwordError && password !== confirmation) ||
    (error === 'mismatch' && !confirmation)
      ? authErrorMessage('mismatch')
      : undefined;

  // Le bouton retour d'Android suit la flèche, sinon il fermerait l'application.
  const back = useCallback(() => {
    if (!submitting) onBack();
  }, [submitting, onBack]);
  useBack(back);

  return (
    <DeskPage scene="key" onBack={onBack} backDisabled={submitting}>
      <ProText variant="title">Nouveau mot de passe</ProText>
      <ProText variant="reading" color="inkMuted">
        Si un compte existe pour cette adresse, vous avez reçu un code par e-mail.
      </ProText>
      <CodeField
        label="Code à 6 chiffres"
        value={code}
        onChange={setCode}
        onComplete={() => passwordField.current?.focus()}
        error={codeError}
        disabled={submitting}
      />
      <TextField
        ref={passwordField}
        label="Nouveau mot de passe"
        password
        hint="8 caractères au minimum."
        value={password}
        onChangeText={setPassword}
        error={passwordError}
        disabled={submitting}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmationField.current?.focus()}
      />
      <TextField
        ref={confirmationField}
        label="Confirmer le mot de passe"
        password
        value={confirmation}
        onChangeText={setConfirmation}
        error={confirmationError}
        disabled={submitting}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <AuthNotice error={error} except={['reset-code', 'password', 'mismatch']} />
      <Button
        label={submitting ? 'Modification en cours' : 'Modifier le mot de passe'}
        loading={submitting}
        onPress={submit}
      />
    </DeskPage>
  );
}
