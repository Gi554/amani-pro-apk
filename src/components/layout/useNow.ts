import { useEffect, useState } from 'react';

const TICK = 15_000;

/** L'heure du téléphone, relue régulièrement pour les délais et le passage à minuit. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK);
    return () => clearInterval(timer);
  }, []);
  return now;
}
