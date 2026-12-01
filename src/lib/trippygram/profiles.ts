import {
  getTrippygramAppearance,
  updateTrippygramAppearance,
  type TrippygramAppearance
} from '@lib/trippygram/customization';
import {getTrippygramNavigationSettings, updateTrippygramNavigationSettings, type TrippygramNavigationSettings} from '@lib/trippygram/navigation';
import {getTrippygramMotionSettings, updateTrippygramMotionSettings, type TrippygramMotionSettings} from '@lib/trippygram/motion';

export type TrippygramProfile = {
  id: string;
  name: string;
  appearance: TrippygramAppearance;
  navigation?: TrippygramNavigationSettings;
  motion?: TrippygramMotionSettings;
};

const STORAGE_KEY = 'trippygram.profiles.v1';

export function getTrippygramProfiles(): TrippygramProfile[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if(!Array.isArray(value)) return [];
    return value.filter((profile): profile is TrippygramProfile =>
      !!profile &&
      typeof profile.id === 'string' &&
      typeof profile.name === 'string' &&
      !!profile.appearance &&
      typeof profile.appearance === 'object'
    );
  } catch {
    return [];
  }
}

function persist(profiles: TrippygramProfile[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Profiles are optional; storage failures must not affect messaging.
  }
}

export function saveTrippygramProfile(name: string) {
  const cleanName = name.trim().slice(0, 32);
  if(!cleanName) return getTrippygramProfiles();

  const profiles = getTrippygramProfiles();
  const profile: TrippygramProfile = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: cleanName,
    appearance: getTrippygramAppearance(),
    navigation: getTrippygramNavigationSettings(),
    motion: getTrippygramMotionSettings()
  };
  profiles.push(profile);
  persist(profiles);
  return profiles;
}

export function loadTrippygramProfile(id: string) {
  const profile = getTrippygramProfiles().find((item) => item.id === id);
  if(!profile) return undefined;
  updateTrippygramAppearance(profile.appearance);
  if(profile.navigation) updateTrippygramNavigationSettings(profile.navigation);
  if(profile.motion) updateTrippygramMotionSettings(profile.motion);
  return profile;
}

export function deleteTrippygramProfile(id: string) {
  const profiles = getTrippygramProfiles().filter((item) => item.id !== id);
  persist(profiles);
  return profiles;
}

export function importTrippygramProfile(value: unknown) {
  if(!value || typeof value !== 'object') return getTrippygramProfiles();
  const imported = value as {name?: unknown; appearance?: unknown; navigation?: unknown; motion?: unknown};
  if(typeof imported.name !== 'string' || !imported.appearance || typeof imported.appearance !== 'object') {
    return getTrippygramProfiles();
  }

  const currentAppearance = getTrippygramAppearance();
  const currentNavigation = getTrippygramNavigationSettings();
  const currentMotion = getTrippygramMotionSettings();

  updateTrippygramAppearance(imported.appearance as Partial<TrippygramAppearance>);
  if(imported.navigation && typeof imported.navigation === 'object') {
    updateTrippygramNavigationSettings(imported.navigation as Partial<TrippygramNavigationSettings>);
  }
  if(imported.motion && typeof imported.motion === 'object') {
    updateTrippygramMotionSettings(imported.motion as Partial<TrippygramMotionSettings>);
  }

  const profiles = saveTrippygramProfile(imported.name);
  updateTrippygramAppearance(currentAppearance);
  updateTrippygramNavigationSettings(currentNavigation);
  updateTrippygramMotionSettings(currentMotion);
  return profiles;
}
