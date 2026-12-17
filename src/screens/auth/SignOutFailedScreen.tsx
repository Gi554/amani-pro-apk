import { Button, DeskPage, ProText } from '../../components';

export interface SignOutFailedScreenProps {
  retrying?: boolean;
  onRetry: () => void;
}

/** La session n'a pas pu être effacée du téléphone. Aucune autre issue que de réessayer. */
export function SignOutFailedScreen({ retrying = false, onRetry }: SignOutFailedScreenProps) {
  return (
    <DeskPage scene="locked">
      <ProText variant="title" accessibilityLiveRegion="polite">
        Déconnexion incomplète
      </ProText>
      <ProText variant="reading" color="inkMuted">
        Votre session est peut-être encore enregistrée ici. Réessayez avant de prêter ce téléphone
        ou de changer de compte.
      </ProText>
      <Button
        label={retrying ? 'Déconnexion en cours' : 'Réessayer la déconnexion'}
        loading={retrying}
        onPress={onRetry}
      />
    </DeskPage>
  );
}
