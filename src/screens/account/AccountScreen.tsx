import type { ReactNode } from 'react';
import { View } from 'react-native';
import {
  Icon,
  MenuRow,
  ObjectPage,
  ProText,
  type IconName,
} from '../../components';
import { radii, spacing, useTheme } from '../../theme';

export interface AccountScreenProps {
  role: 'PROFESSIONAL' | 'VOLUNTEER';
  /** Chaque entrée n'apparaît que si sa page s'ouvre déjà. */
  onOpenProfile?: () => void;
  onOpenApplication?: () => void;
  onOpenNoticeSettings?: () => void;
  onBack: () => void;
}

/**
 * Compte et confidentialité. Explique ce que l'application fait réellement, sans promettre
 * de protection ou de suppression que le serveur n'a pas confirmées.
 */
export function AccountScreen({
  role,
  onOpenProfile,
  onOpenApplication,
  onOpenNoticeSettings,
  onBack,
}: AccountScreenProps) {
  const people = role === 'VOLUNTEER' ? 'les personnes que vous accompagnez' : 'vos patients';
  const links = [
    onOpenProfile && {
      icon: 'person' as const,
      label: 'Mon profil',
      detail: 'Ce que les personnes lisent',
      onPress: onOpenProfile,
    },
    onOpenApplication && {
      icon: 'attach' as const,
      label: 'Mon dossier',
      detail: 'Justificatifs et validation du compte',
      onPress: onOpenApplication,
    },
    onOpenNoticeSettings && {
      icon: 'bell' as const,
      label: 'Notifications',
      detail: 'Choisir ce qui vous est signalé',
      onPress: onOpenNoticeSettings,
    },
  ].filter((link) => !!link);
  return (
    <ObjectPage
      title="Compte et confidentialité"
      summary="Ce que l’application protège"
      object="key"
      refreshing={false}
      onRefresh={() => {}}
      onBack={onBack}
    >
      {links.length ? (
        <View>
          {links.map((link) => (
            <MenuRow key={link.label} {...link} />
          ))}
        </View>
      ) : null}
      <View style={{ gap: spacing.md }}>
        <ProText variant="heading">Comment vos données sont tenues</ProText>
        <Fact icon="lock" title="Verrouillage">
          Dès que vous quittez Amani Pro, votre espace se verrouille. Pour revenir, il faut
          l’empreinte, le visage ou le code de ce téléphone.
        </Fact>
        <Fact icon="bell" title="Notifications discrètes">
          Elles disent ce qui arrive, jamais qui écrit ni ce qui est écrit. Rien ne s’affiche sur
          l’écran verrouillé dans cette version.
        </Fact>
        <Fact icon="eye" title="Ce que vous voyez">
          {`Le dossier partagé contient les éléments que ${people} choisissent de vous montrer. L’application revérifie les partages chaque minute pendant la consultation du dossier. Vous pouvez aussi l’actualiser à tout moment.`}
        </Fact>
        <Fact icon="person" title="Pseudonymes">
          Une personne qui a choisi un pseudonyme apparaît sous ce pseudonyme dans les listes,
          les messages et l’agenda. Les statistiques ne montrent personne.
        </Fact>
        <Fact icon="pen" title="Pas de notes dans l’application">
          Amani Pro ne propose pas de carnet de notes cliniques. N’en écrivez pas dans les messages, les
          ressources ou les réclamations.
        </Fact>
      </View>
      <ProText variant="caption" color="inkMuted">
        Pour toute question sur la conservation ou la suppression de vos données, contactez
        l’équipe Amani.
      </ProText>
    </ObjectPage>
  );
}

interface FactProps {
  icon: IconName;
  title: string;
  children: ReactNode;
}

function Fact({ icon, title, children }: FactProps) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      style={{
        flexDirection: 'row',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radii.page,
        backgroundColor: colors.surface,
      }}
    >
      <Icon name={icon} />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <ProText variant="bodyStrong">{title}</ProText>
        <ProText>{children}</ProText>
      </View>
    </View>
  );
}
