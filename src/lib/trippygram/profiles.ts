import {
  getTrippygramAppearance,
  updateTrippygramAppearance,
  type TrippygramAppearance
} from '@lib/trippygram/customization';

export type TrippygramProfile = {
  id: string;
  name: string;
  appearance: TrippygramAppearance;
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
    appearance: getTrippygramAppearance()
  };
  profiles.push(profile);
  persist(profiles);
  return profiles;
}

export function loadTrippygramProfile(id: string) {
  const profile = getTrippygramProfiles().find((item) => item.id === id);
  if(!profile) return undefined;
  updateTrippygramAppearance(profile.appearance);
  return profile;
}

export function deleteTrippygramProfile(id: string) {
  const profiles = getTrippygramProfiles().filter((item) => item.id !== id);
  persist(profiles);
  return profiles;
}

export function importTrippygramProfile(value: unknown) {
  if(!value || typeof value !== 'object') return getTrippygramProfiles();
  const imported = value as {name?: unknown; appearance?: unknown};
  if(typeof imported.name !== 'string' || !imported.appearance || typeof imported.appearance !== 'object') {
    return getTrippygramProfiles();
  }

  const currentAppearance = getTrippygramAppearance();
  updateTrippygramAppearance(imported.appearance as Partial<TrippygramAppearance>);
  const profiles = saveTrippygramProfile(imported.name);
  updateTrippygramAppearance(currentAppearance);
  return profiles;
}
