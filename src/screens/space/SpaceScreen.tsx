import { useCallback, useEffect, useState } from 'react';
import { BackHandler, ScrollView, useWindowDimensions, View } from 'react-native';
import {
  Button,
  ConfirmPanel,
  DeskHeader,
  DeskTile,
  MenuRow,
  Notice,
  ProText,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';
import { roleName, spaceMenu, type SpacePage, type SpaceRole } from './spaceRules';

export interface SpaceScreenProps {
  role: SpaceRole;
  /** Pages prêtes à s'ouvrir. Les autres n'apparaissent pas. */
  pages: readonly SpacePage[];
  /** Une notification est arrivée depuis la dernière lecture. */
  newNotice?: boolean;
  /** Rappelle d'utiliser un compte de test. */
  testOnly?: boolean;
  /** Bloque les entrées pendant une autre demande. */
  busy?: boolean;
  /** Version installée, par exemple « Version 1.4 (12) ». Absente si elle est inconnue. */
  version?: string | null;
  onOpen: (page: SpacePage) => void;
  /** Appelé après la confirmation à l'écran. */
  onSignOut: () => void;
}

/** Onglet Espace : l'argent, les groupes, les ressources et le compte. À placer dans `WorkspaceFrame`. */
export function SpaceScreen({
  role,
  pages,
  newNotice = false,
  testOnly = false,
  busy = false,
  version,
  onOpen,
  onSignOut,
}: SpaceScreenProps) {
  const { colors } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const [leaving, setLeaving] = useState(false);
  const menu = spaceMenu(role, pages, newNotice);
  const stay = useCallback(() => setLeaving(false), []);
  // Le bouton retour ne sert ici qu'à fermer la question. Sinon, il garde son rôle dans l'onglet.
  useEffect(() => {
    if (!leaving) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) stay();
      return true;
    });
    return () => subscription.remove();
  }, [leaving, busy, stay]);

  // Deux par ligne quand les mots tiennent, sinon une seule.
  const pair = width / Math.max(1, fontScale) >= 320;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <DeskHeader title="Mon espace" summary={roleName[role]} object="tray" />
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
        {testOnly ? (
          <Notice icon="lock" message="Préversion : utilisez uniquement un compte de test." />
        ) : null}
        {menu.tiles.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            {menu.tiles.map(({ page, ...tile }) => (
              <View key={page} style={{ flexBasis: pair ? '40%' : '100%', flexGrow: 1 }}>
                <DeskTile {...tile} disabled={busy} onPress={() => onOpen(page)} />
              </View>
            ))}
          </View>
        ) : null}
        {menu.money.length ? (
          <View>
            <ProText variant="heading">Mon activité</ProText>
            {menu.money.map(({ page, ...row }) => (
              <MenuRow key={page} {...row} disabled={busy} onPress={() => onOpen(page)} />
            ))}
          </View>
        ) : null}
        <View style={{ gap: spacing.md }}>
          {menu.account.length ? (
            <View>
              <ProText variant="heading">Mon compte</ProText>
              {menu.account.map(({ page, ...row }) => (
                <MenuRow key={page} {...row} disabled={busy} onPress={() => onOpen(page)} />
              ))}
            </View>
          ) : null}
          {leaving ? (
            <ConfirmPanel
              title="Se déconnecter ?"
              message="Vous devrez vous identifier à nouveau pour revoir vos rendez-vous et vos messages."
              confirmLabel="Oui, me déconnecter"
              busy={busy}
              onConfirm={onSignOut}
              onCancel={stay}
            />
          ) : (
            <Button
              variant="outline"
              icon="lock"
              label="Se déconnecter"
              disabled={busy}
              onPress={() => setLeaving(true)}
            />
          )}
          {version ? (
            <ProText variant="caption" color="inkMuted" align="center" selectable>
              {version}
            </ProText>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}
