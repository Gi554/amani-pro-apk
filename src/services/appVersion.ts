import {nativeApplicationVersion, nativeBuildVersion} from 'expo-application';

// Read the actual installed binary. Expo Go reports its own version.
export const version = nativeApplicationVersion;
export const versionCode = nativeBuildVersion && /^[1-9]\d*$/.test(nativeBuildVersion)
  ? Number(nativeBuildVersion) : null;
export const versionLabel = version && versionCode ? `Version ${version} (${versionCode})` : null;
