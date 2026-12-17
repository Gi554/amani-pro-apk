import { View } from 'react-native';
import { spacing } from '../../theme';
import { Button } from '../actions/Button';
import { ProText } from '../text/ProText';

export interface PageLinksProps {
  page: number;
  /** Le serveur annonce une autre page. */
  next: boolean;
  busy: boolean;
  onOpenPage: (page: number) => void;
}

/** N'apparaît que s'il y a plusieurs pages. */
export function PageLinks({ page, next, busy, onOpenPage }: PageLinksProps) {
  if (page === 1 && !next) return null;
  return (
    <View style={{ gap: spacing.xs }}>
      <ProText color="inkMuted" align="center">
        {`Page ${page}`}
      </ProText>
      {next ? (
        <Button
          variant="outline"
          label="Page suivante"
          disabled={busy}
          onPress={() => onOpenPage(page + 1)}
        />
      ) : null}
      {page > 1 ? (
        <Button
          variant="outline"
          label="Page précédente"
          disabled={busy}
          onPress={() => onOpenPage(page - 1)}
        />
      ) : null}
    </View>
  );
}
