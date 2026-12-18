import { View } from 'react-native';
import { spacing } from '../../theme';
import { Button } from '../actions/Button';
import { DeskPicture } from '../desk/DeskPicture';
import { Notice } from './Notice';

export interface ReadFailedProps {
  /** Ce qui n'a pas pu être lu, par exemple « Agenda indisponible ». */
  title: string;
  message: string;
  retrying?: boolean;
  onRetry: () => void;
  /** Une version plus ancienne est encore affichée : pas de dessin, la page reste lisible. */
  stale?: boolean;
}

/** Une lecture à relancer. Relire ne fait rien partir : le bouton dit seulement « Réessayer ». */
export function ReadFailed({
  title,
  message,
  retrying = false,
  onRetry,
  stale = false,
}: ReadFailedProps) {
  return (
    <View style={{ gap: spacing.md }}>
      <Notice title={title} message={message} />
      {stale ? null : <DeskPicture scene="unplugged" />}
      <Button
        variant={stale ? 'outline' : 'primary'}
        label="Réessayer"
        loading={retrying}
        onPress={onRetry}
      />
    </View>
  );
}
