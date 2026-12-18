import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/** Le bouton retour d'Android suit la flèche de la page. */
export function useBack(onBack: () => void, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack, enabled]);
}
