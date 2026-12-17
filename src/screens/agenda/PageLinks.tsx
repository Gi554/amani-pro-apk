import { View } from 'react-native';
import { Button, ProText } from '../../components';
import { spacing } from '../../theme';
import type { AgendaPage } from './agendaRules';

export interface PageLinksProps {
  agenda: Pick<AgendaPage, 'page' | 'next'>;
  busy: boolean;
  onOpenPage: (page: number) => void;
}

export function PageLinks({ agenda: { page, next }, busy, onOpenPage }: PageLinksProps) {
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
