import type { fontFamilies } from './typography';

type FontName = (typeof fontFamilies)[keyof typeof fontFamilies];

/** À passer à `useFonts` d'`expo-font`, une fois, à la racine de l'application. */
export const fontAssets: Record<FontName, number> = {
  'AmaniPro-Body': require('../assets/fonts/Figtree-Regular.ttf'),
  'AmaniPro-Title': require('../assets/fonts/Figtree-SemiBold.ttf'),
  'AmaniPro-Strong': require('../assets/fonts/Figtree-Bold.ttf'),
  'AmaniPro-Local': require('../assets/fonts/NotoSans-Regular.ttf'),
  'AmaniPro-LocalStrong': require('../assets/fonts/NotoSans-Bold.ttf'),
};
