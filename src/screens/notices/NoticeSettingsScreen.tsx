import { View } from 'react-native';
import {
  Button,
  DeskPicture,
  Loading,
  Notice,
  ObjectPage,
  ProText,
  SwitchRow,
} from '../../components';
import { noticeErrorMessage, type NoticeError } from './noticeMessages';
import { choices, type NoticeChoice, type NoticePreferences } from './noticeRules';

export interface NoticeSettingsScreenProps {
  /** `undefined` tant que rien n'a été lu. */
  preferences?: NoticePreferences;
  busy?: boolean;
  error?: NoticeError;
  /** Change un réglage à la fois. Il n'apparaît changé que lorsque le serveur l'a confirmé. */
  onToggle: (choice: NoticeChoice) => void;
  onReload: () => void;
  onBack: () => void;
}

/** Ce que le compte signale. Les réglages suivent la personne sur tous ses appareils. */
export function NoticeSettingsScreen({
  preferences,
  busy = false,
  error,
  onToggle,
  onReload,
  onBack,
}: NoticeSettingsScreenProps) {
  const doubtful = error === 'notice-settings';
  return (
    <ObjectPage
      title="Réglages"
      summary="Ce qui vous est signalé"
      object="notes"
      heading="Notifications"
      refreshing={busy && !!preferences}
      onRefresh={onReload}
      onBack={onBack}
    >
      {error ? <Notice message={noticeErrorMessage(error)} /> : null}
      {preferences ? (
        preferences.inApp ? (
          <View>
            {choices(preferences).map(({ key, label, detail }) => (
              <SwitchRow
                key={key}
                label={label}
                detail={detail}
                value={preferences[key]}
                disabled={busy || doubtful}
                onToggle={() => onToggle(key)}
              />
            ))}
          </View>
        ) : (
          <Notice
            icon="bell"
            title="Notifications coupées"
            message="Ce compte ne reçoit aucune notification. Ces réglages n’ont pas d’effet pour le moment."
          />
        )
      ) : error ? (
        <DeskPicture scene="unplugged" />
      ) : (
        <Loading label="Lecture de vos réglages" />
      )}
      {preferences ? (
        <Notice
          icon="lock"
          message="Rien ne s’affiche sur l’écran verrouillé dans cette version. Ouvrez Amani Pro pour voir les nouveautés."
        />
      ) : null}
      {error ? (
        <Button label="Relire mes réglages" loading={busy} onPress={onReload} />
      ) : null}
      {preferences?.inApp ? (
        <ProText variant="caption" color="inkMuted">
          Ces choix s’appliquent à votre compte, sur tous vos appareils.
        </ProText>
      ) : null}
    </ObjectPage>
  );
}
