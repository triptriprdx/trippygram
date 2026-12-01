export type TrippygramMotionSettings = {
  enabled: boolean;
  speed: number;
  screenTransitions: boolean;
  chatTransitions: boolean;
  buttonTransitions: boolean;
};

const STORAGE_KEY = 'trippygram.motion.v1';

export const DEFAULT_TRIPPYGRAM_MOTION: TrippygramMotionSettings = {
  enabled: true,
  speed: 1,
  screenTransitions: true,
  chatTransitions: true,
  buttonTransitions: true
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

export function getTrippygramMotionSettings(): TrippygramMotionSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if(!saved || typeof saved !== 'object') return {...DEFAULT_TRIPPYGRAM_MOTION};
    return {
      enabled: typeof saved.enabled === 'boolean' ? saved.enabled : true,
      speed: clamp(Number(saved.speed ?? 1), 0.5, 1.5),
      screenTransitions: typeof saved.screenTransitions === 'boolean' ? saved.screenTransitions : true,
      chatTransitions: typeof saved.chatTransitions === 'boolean' ? saved.chatTransitions : true,
      buttonTransitions: typeof saved.buttonTransitions === 'boolean' ? saved.buttonTransitions : true
    };
  } catch {
    return {...DEFAULT_TRIPPYGRAM_MOTION};
  }
}

export function applyTrippygramMotion(settings = getTrippygramMotionSettings()) {
  if(typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--trippygram-motion-duration', `${0.22 * settings.speed}s`);
  root.style.setProperty('--trippygram-motion-speed', String(settings.speed));
  const apply = () => {
    document.body?.classList.toggle('trippygram-motion-disabled', !settings.enabled);
    document.body?.classList.toggle('trippygram-screen-transitions-disabled', !settings.screenTransitions);
    document.body?.classList.toggle('trippygram-chat-transitions-disabled', !settings.chatTransitions);
    document.body?.classList.toggle('trippygram-button-transitions-disabled', !settings.buttonTransitions);
  };
  apply();
  if(!document.body) document.addEventListener('DOMContentLoaded', apply, {once: true});
}

export function updateTrippygramMotionSettings(patch: Partial<TrippygramMotionSettings>) {
  const next = {...getTrippygramMotionSettings(), ...patch};
  next.speed = clamp(Number(next.speed), 0.5, 1.5);
  for(const key of ['enabled', 'screenTransitions', 'chatTransitions', 'buttonTransitions'] as const) {
    next[key] = Boolean(next[key]);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Motion preferences remain active for this session if storage is unavailable.
  }
  applyTrippygramMotion(next);
  return next;
}

export function resetTrippygramMotionSettings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Defaults still apply for this session.
  }
  applyTrippygramMotion(DEFAULT_TRIPPYGRAM_MOTION);
  return {...DEFAULT_TRIPPYGRAM_MOTION};
}

applyTrippygramMotion();
