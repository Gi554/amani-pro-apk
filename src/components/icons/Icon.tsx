import Svg, { Path } from 'react-native-svg';
import { sizes, useTheme } from '../../theme';
import { iconPaths, type IconName } from './iconPaths';

export interface IconProps {
  name: IconName;
  size?: number;
  /** Par défaut, la couleur du texte principal. */
  color?: string;
}

/** Toujours décorative : le libellé est porté par l'élément qui la contient. */
export function Icon({ name, size = sizes.icon, color }: IconProps) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d={iconPaths[name]}
        fill="none"
        stroke={color ?? colors.ink}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
