import { useCallback, useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { Button, DeskPage, Notice, ProText, TextField, TextLink } from '../../components';
import { AuthNotice } from './AuthNotice';
import { authErrorMessage, type AuthError } from './authErrors';
import { useClearAfterFailure } from './useClearAfterFailure';
import { isEmail } from './validation';

export interface LoginScreenProps {
  /** Adresse déjà saisie sur un autre écran. */
  initialEmail?: string;
  submitting?: boolean;
  error?: AuthError;
  /** Retour d'un changement de mot de passe réussi. */
  passwordChanged?: boolean;
  /** Préversion : rappelle de n'utiliser qu'un compte de test. */
  testOnly?: boolean;
  /** Adresse sans espace autour, mot de passe tel quel. */
  onSubmit: (email: string, password: string) => void;
  /** Reçoit l'adresse déjà saisie, parfois vide. */
  onForgotPassword: (email: string) => void;
  onCreateAccount: () => void;
}

export function LoginScreen({
  initialEmail = '',
  submitting = false,
  error,
  passwordChanged = false,
  testOnly = false,
  onSubmit,
  onForgotPassword,
  onCreateAccount,
}: LoginScreenProps) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [checked, setChecked] = useState(false);
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  useClearAfterFailure(submitting, error, useCallback(() => {
    setPassword('');
    setChecked(false);
  }, []));

  function submit() {
    if (submitting) return;
    setChecked(true);
    if (isEmail(email) && password) onSubmit(email.trim(), password);
  }

  return (
    <DeskPage scene="work">
      <ProText variant="title">Votre espace de travail</ProText>
      {testOnly ? (
        <Notice icon="lock" message="Préversion : utilisez uniquement un compte de test." />
      ) : null}
      {passwordChanged && !error ? (
        <Notice icon="check" message="Mot de passe modifié. Connectez-vous pour continuer." />
      ) : null}
      <TextField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        error={
          (checked && !isEmail(email)) || error === 'email' ? authErrorMessage('email') : undefined
        }
        disabled={submitting}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordField.current?.focus()}
      />
      <TextField
        ref={passwordField}
        label="Mot de passe"
        password
        value={password}
        onChangeText={setPassword}
        error={checked && !password ? 'Saisissez votre mot de passe.' : undefined}
        disabled={submitting}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <AuthNotice error={error} except={['email']} />
      <Button
        label={submitting ? 'Vérification en cours' : 'Continuer'}
        loading={submitting}
        onPress={submit}
      />
      <TextLink
        label="Mot de passe oublié"
        align="center"
        disabled={submitting}
        onPress={() => onForgotPassword(email.trim())}
      />
      <Button
        label="Créer un compte"
        variant="outline"
        disabled={submitting}
        onPress={onCreateAccount}
      />
    </DeskPage>
  );
}
