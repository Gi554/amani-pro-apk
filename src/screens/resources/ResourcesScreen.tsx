import { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Button,
  DeskPicture,
  DeskThumb,
  Icon,
  Loading,
  Notice,
  ObjectPage,
  ProText,
  SegmentedControl,
  TextField,
} from '../../components';
import { borders, sizes, spacing, useTheme } from '../../theme';
import { dateName } from '../finance/financeRules';
import {
  doneText,
  kindOf,
  resourceErrorMessage,
  statusText,
  type ResourceError,
} from './resourceMessages';
import { findResources, statusOf, type Resource, type ResourceStatus } from './resourceRules';

export interface ResourcesScreenProps {
  /** Ressources de ce compte. `undefined` tant que rien n'a été lu. */
  resources?: readonly Resource[];
  refreshing?: boolean;
  error?: ResourceError;
  /** Dernière action confirmée par le serveur. */
  done?: keyof typeof doneText;
  onRefresh: () => void;
  onCreate: () => void;
  onOpen: (id: number) => void;
  onBack: () => void;
}

const tabs = (['draft', 'published', 'archived'] as const).map((value) => ({
  value,
  label: statusText[value].tab,
}));

/** À partir de là, une recherche devient utile. */
const SEARCH_FROM = 6;

/** Vidéos, audios, documents et images de ce compte. */
export function ResourcesScreen({
  resources,
  refreshing = false,
  error,
  done,
  onRefresh,
  onCreate,
  onOpen,
  onBack,
}: ResourcesScreenProps) {
  const [status, setStatus] = useState<ResourceStatus>('draft');
  const [query, setQuery] = useState('');
  const rows = findResources(resources ?? [], status, query);
  const first = resources && !resources.length && !error;
  return (
    <ObjectPage
      title="Mes ressources"
      summary="Vidéos, audios et documents"
      object="media"
      refreshing={refreshing && !!resources}
      onRefresh={onRefresh}
      onBack={onBack}
    >
      {error ? (
        <Notice
          title={resources ? undefined : 'Ressources indisponibles'}
          message={resourceErrorMessage(error)}
        />
      ) : done ? (
        <Notice icon="check" message={doneText[done]} />
      ) : null}
      {first ? (
        <View style={{ gap: spacing.md }}>
          <DeskPicture scene="media" />
          <ProText variant="heading">Votre première ressource</ProText>
          <ProText variant="reading" color="inkMuted">
            Préparez une vidéo, un audio, un document ou une image. Elle reste un brouillon.
          </ProText>
        </View>
      ) : null}
      {resources ? (
        <Button label="Ajouter une ressource" disabled={refreshing} onPress={onCreate} />
      ) : null}
      {resources?.length ? (
        <View style={{ gap: spacing.md }}>
          <SegmentedControl options={tabs} value={status} onChange={setStatus} />
          {resources.length >= SEARCH_FROM || query ? (
            <TextField
              label="Rechercher"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              returnKeyType="search"
            />
          ) : null}
          {rows.length ? (
            <View>
              {rows.map((row) => (
                <ResourceRow
                  key={row.id}
                  row={row}
                  disabled={refreshing}
                  onPress={() => onOpen(row.id)}
                />
              ))}
            </View>
          ) : (
            <ProText variant="reading" color="inkMuted" accessibilityLiveRegion="polite">
              {query.trim() ? 'Aucun résultat dans cette liste.' : statusText[status].empty}
            </ProText>
          )}
        </View>
      ) : null}
      {resources ? null : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label="Lecture de vos ressources" />
      )}
      {refreshing && !resources ? null : (
        <Button
          variant="outline"
          label={error ? 'Relire la liste' : 'Actualiser'}
          loading={refreshing}
          onPress={onRefresh}
        />
      )}
    </ObjectPage>
  );
}

interface ResourceRowProps {
  row: Resource;
  disabled: boolean;
  onPress: () => void;
}

function ResourceRow({ row, disabled, onPress }: ResourceRowProps) {
  const { colors } = useTheme();
  const { label, art } = kindOf(row.kind);
  const detail = `${label}, ${dateName(Date.parse(row.stamp))}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[row.title, detail, statusText[statusOf(row)].label].join('. ')}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: borders.line,
        borderBottomColor: colors.line,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <DeskThumb art={art} />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <ProText variant="bodyStrong">{row.title}</ProText>
        <ProText variant="caption" color="inkMuted">
          {detail}
        </ProText>
      </View>
      <Icon name="chevron" />
    </Pressable>
  );
}
