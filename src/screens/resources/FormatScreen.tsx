import { useWindowDimensions, View } from 'react-native';
import { DeskTile, Notice, PlainPage, ProText, useBack } from '../../components';
import { spacing } from '../../theme';
import { kinds } from './resourceMessages';
import type { ResourceKind } from './resourceRules';

export interface FormatScreenProps {
  onChoose: (kind: ResourceKind) => void;
  onBack: () => void;
}

/** Choisir ce que l'on prépare : cinq formats. */
export function FormatScreen({ onChoose, onBack }: FormatScreenProps) {
  useBack(onBack);
  const { width, fontScale } = useWindowDimensions();
  const pair = width / Math.max(1, fontScale) >= 320;
  return (
    <PlainPage onBack={onBack} heading="Mes ressources">
      <ProText variant="title">Que voulez-vous préparer ?</ProText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {(Object.keys(kinds) as ResourceKind[]).map((kind) => {
          const { label, detail, art } = kinds[kind];
          return (
            <View key={kind} style={{ flexBasis: pair ? '40%' : '100%', flexGrow: 1 }}>
              <DeskTile art={art} label={label} detail={detail} onPress={() => onChoose(kind)} />
            </View>
          );
        })}
      </View>
      <Notice
        icon="lock"
        message="N’y mettez aucun nom ni détail sur une personne que vous suivez."
      />
    </PlainPage>
  );
}
