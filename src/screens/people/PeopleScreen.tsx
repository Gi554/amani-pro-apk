import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import {
  Button,
  DeskHeader,
  DeskPicture,
  Icon,
  Loading,
  Monogram,
  Notice,
  PageLinks,
  ProText,
} from '../../components';
import { borders, radii, sizes, spacing, useTheme } from '../../theme';
import { doneMessage, peopleErrorMessage, peopleWords, type PeopleError } from './peopleMessages';
import { split, type PeopleDone, type PeoplePage, type PersonLink, type Role } from './peopleRules';

export interface PeopleScreenProps {
  role: Role;
  /** `undefined` tant que rien n'a été lu. */
  links?: PeoplePage;
  refreshing?: boolean;
  error?: PeopleError;
  /** Dernière décision confirmée par le serveur. */
  done?: PeopleDone;
  onOpenPage: (page: number) => void;
  onOpenRequest: (id: number) => void;
  onOpenPerson: (id: number) => void;
}

/** Onglet Patients, ou Personnes pour un référent. À placer dans `WorkspaceFrame`. */
export function PeopleScreen({
  role,
  links,
  refreshing = false,
  error,
  done,
  onOpenPage,
  onOpenRequest,
  onOpenPerson,
}: PeopleScreenProps) {
  const { colors } = useTheme();
  const words = peopleWords[role];
  const refresh = () => onOpenPage(links?.page ?? 1);
  const { requests, people } = split(links?.rows ?? []);
  const empty = links && !links.rows.length;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing && !!links} onRefresh={refresh} />}
    >
      <DeskHeader title={words.title} summary="Les noms restent discrets" object="armchair" />
      <View
        style={{
          flexGrow: 1,
          gap: spacing.lg,
          marginTop: -radii.page,
          padding: spacing.gutter,
          borderTopLeftRadius: radii.page,
          borderTopRightRadius: radii.page,
          backgroundColor: colors.paper,
        }}
      >
        {error ? (
          <Notice
            title={links ? 'Liste non actualisée' : 'Liste indisponible'}
            message={peopleErrorMessage(error)}
          />
        ) : done ? (
          <Notice icon="check" message={doneMessage(done)} />
        ) : null}
        {requests.length ? (
          <View style={{ gap: spacing.sm }}>
            <ProText variant="heading">Demandes à lire</ProText>
            {requests.map((link) => (
              <RequestCard key={link.id} link={link} onPress={() => onOpenRequest(link.id)} />
            ))}
          </View>
        ) : null}
        {links && !empty ? (
          <View>
            <ProText variant="heading">{words.followed}</ProText>
            {people.length ? (
              people.map((link) => (
                <PersonRow key={link.id} link={link} onPress={() => onOpenPerson(link.id)} />
              ))
            ) : (
              <ProText variant="reading" color="inkMuted" style={{ paddingTop: spacing.xs }}>
                {words.none}
              </ProText>
            )}
          </View>
        ) : null}
        {empty ? (
          links.page === 1 && !links.more ? (
            <View style={{ gap: spacing.md }}>
              <DeskPicture scene="seats" />
              <ProText variant="heading">Personne pour l’instant</ProText>
              <ProText variant="reading" color="inkMuted">
                Les demandes de suivi arriveront ici. Vous choisirez de les accepter ou non.
              </ProText>
            </View>
          ) : (
            <ProText variant="reading">Rien sur cette page.</ProText>
          )
        ) : null}
        {links ? (
          <PageLinks
            page={links.page}
            next={links.more}
            busy={refreshing}
            onOpenPage={onOpenPage}
          />
        ) : error ? (
          <DeskPicture scene="unplugged" />
        ) : (
          <Loading label="Lecture de la liste" />
        )}
        {refreshing && !links ? null : (
          <Button
            variant="outline"
            label={error ? 'Relire la liste' : 'Actualiser'}
            loading={refreshing}
            onPress={refresh}
          />
        )}
      </View>
    </ScrollView>
  );
}

interface LinkProps {
  link: PersonLink;
  onPress: () => void;
}

function RequestCard({ link, onPress }: LinkProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${link.label}. Demande de suivi à lire`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.row,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radii.button,
        backgroundColor: colors.wait,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ flex: 1 }}>
        <ProText variant="button" color="onWait">
          {link.label}
        </ProText>
        <ProText color="onWait">Demande de suivi</ProText>
      </View>
      <Icon name="chevron" color={colors.onWait} />
    </Pressable>
  );
}

function PersonRow({ link, onPress }: LinkProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ouvrir le dossier de ${link.label}`}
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
      <Monogram pseudonym={link.label} />
      <ProText variant="bodyStrong" style={{ flex: 1 }}>
        {link.label}
      </ProText>
      <Icon name="chevron" />
    </Pressable>
  );
}
