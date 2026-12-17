import { View } from 'react-native';
import { borders, radii, spacing, useTheme } from '../../theme';
import { Icon } from '../icons/Icon';
import { ProText } from '../text/ProText';

export interface TimelineStep {
  label: string;
  detail?: string;
  state: 'done' | 'current' | 'next';
}

const spoken = { done: 'terminé', current: 'en cours', next: 'à venir' } as const;
const MARK = 30;

/** Étapes reliées par le fil. L'état se lit à la forme et au texte, pas seulement à la couleur. */
export function Timeline({ steps }: { steps: readonly TimelineStep[] }) {
  const { colors } = useTheme();
  return (
    <View>
      {steps.map(({ label, detail, state }, index) => {
        const last = index === steps.length - 1;
        return (
          <View
            key={label}
            accessible
            accessibilityLabel={[`${label}, ${spoken[state]}`, detail].filter(Boolean).join('. ')}
            style={{ flexDirection: 'row', gap: spacing.md }}
          >
            <View style={{ width: MARK, alignItems: 'center' }}>
              <View
                style={{
                  width: MARK,
                  height: MARK,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: radii.small,
                  borderWidth: state === 'current' ? borders.thread : borders.control,
                  borderColor: state === 'next' ? colors.control : colors.action,
                  backgroundColor: state === 'done' ? colors.action : colors.paper,
                }}
              >
                {state === 'done' ? <Icon name="check" size={18} color={colors.onAction} /> : null}
              </View>
              {last ? null : (
                <View
                  style={{
                    flex: 1,
                    width: borders.thread,
                    minHeight: spacing.md,
                    backgroundColor: state === 'done' ? colors.action : colors.line,
                  }}
                />
              )}
            </View>
            <View style={{ flex: 1, paddingTop: spacing.xxs, paddingBottom: last ? 0 : spacing.md }}>
              <ProText variant="bodyStrong" color={state === 'next' ? 'inkMuted' : 'ink'}>
                {label}
              </ProText>
              {detail ? (
                <ProText variant="caption" color="inkMuted">
                  {detail}
                </ProText>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
