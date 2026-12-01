export type TrippygramAppearance = {
  accentColor: string;
  backgroundColor: string | null;
  textColor: string | null;
  glassEnabled: boolean;
  glassOpacity: number;
  glassBlur: number;
  cornerRadius: number;
  bubbleRadius: number;
  shadowStrength: number;
  interfaceScale: number;
};

const STORAGE_KEY = 'trippygram.appearance.v1';

export const DEFAULT_TRIPPYGRAM_APPEARANCE: TrippygramAppearance = {
  accentColor: '#5b8cff',
  backgroundColor: null,
  textColor: null,
  glassEnabled: true,
  glassOpacity: 0.72,
  glassBlur: 18,
  cornerRadius: 22,
  bubbleRadius: 18,
  shadowStrength: 55,
  interfaceScale: 100
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

export function getTrippygramAppearance(): TrippygramAppearance {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if(!saved || typeof saved !== 'object') return {...DEFAULT_TRIPPYGRAM_APPEARANCE};

    return {
      accentColor: /^#[0-9a-f]{6}$/i.test(saved.accentColor) ? saved.accentColor : DEFAULT_TRIPPYGRAM_APPEARANCE.accentColor,
      backgroundColor: typeof saved.backgroundColor === 'string' && /^#[0-9a-f]{6}$/i.test(saved.backgroundColor) ? saved.backgroundColor : null,
      textColor: typeof saved.textColor === 'string' && /^#[0-9a-f]{6}$/i.test(saved.textColor) ? saved.textColor : null,
      glassEnabled: typeof saved.glassEnabled === 'boolean' ? saved.glassEnabled : DEFAULT_TRIPPYGRAM_APPEARANCE.glassEnabled,
      glassOpacity: clamp(Number(saved.glassOpacity), 0.35, 0.95),
      glassBlur: clamp(Number(saved.glassBlur), 0, 32),
      cornerRadius: clamp(Number(saved.cornerRadius), 8, 32),
      bubbleRadius: saved.bubbleRadius === undefined ? DEFAULT_TRIPPYGRAM_APPEARANCE.bubbleRadius : clamp(Number(saved.bubbleRadius), 8, 28),
      shadowStrength: saved.shadowStrength === undefined ? DEFAULT_TRIPPYGRAM_APPEARANCE.shadowStrength : clamp(Number(saved.shadowStrength), 0, 100),
      interfaceScale: saved.interfaceScale === undefined ? DEFAULT_TRIPPYGRAM_APPEARANCE.interfaceScale : clamp(Number(saved.interfaceScale), 90, 110)
    };
  } catch {
    return {...DEFAULT_TRIPPYGRAM_APPEARANCE};
  }
}

export function applyTrippygramAppearance(settings = getTrippygramAppearance()) {
  if(typeof document === 'undefined') return;

  const root = document.documentElement;
  const [red, green, blue] = settings.accentColor.slice(1).match(/.{2}/g)!.map((part) => parseInt(part, 16));
  root.style.setProperty('--trippygram-accent-color', settings.accentColor);
  root.style.setProperty('--trippygram-accent-rgb', `${red}, ${green}, ${blue}`);
  root.style.setProperty('--trippygram-glass-opacity', String(settings.glassOpacity));
  root.style.setProperty('--trippygram-glass-blur', `${settings.glassBlur}px`);
  root.style.setProperty('--trippygram-radius', `${settings.cornerRadius}px`);
  root.style.setProperty('--trippygram-bubble-radius', `${settings.bubbleRadius}px`);
  root.style.setProperty('--trippygram-shadow-strength', String(settings.shadowStrength / 100));
  root.style.setProperty('--trippygram-interface-scale', String(settings.interfaceScale / 100));
  root.style.setProperty('--primary-color', settings.accentColor);
  if(settings.backgroundColor) root.style.setProperty('--surface-color', settings.backgroundColor);
  else root.style.removeProperty('--surface-color');
  if(settings.textColor) root.style.setProperty('--primary-text-color', settings.textColor);
  else root.style.removeProperty('--primary-text-color');
  root.style.setProperty('--primary-color-rgb', `${red}, ${green}, ${blue}`);
  root.style.setProperty('--main-column-border-radius', `${settings.cornerRadius}px`);

  const applyBodyClass = () => document.body?.classList.toggle('trippygram-glass-enabled', settings.glassEnabled);
  applyBodyClass();
  if(!document.body) document.addEventListener('DOMContentLoaded', applyBodyClass, {once: true});
}

export function updateTrippygramAppearance(patch: Partial<TrippygramAppearance>) {
  const next = {...getTrippygramAppearance(), ...patch};
  next.glassEnabled = typeof next.glassEnabled === 'boolean' ? next.glassEnabled : DEFAULT_TRIPPYGRAM_APPEARANCE.glassEnabled;
  next.glassOpacity = clamp(next.glassOpacity, 0.35, 0.95);
  next.glassBlur = clamp(next.glassBlur, 0, 32);
  next.cornerRadius = clamp(next.cornerRadius, 8, 32);
  next.bubbleRadius = clamp(next.bubbleRadius, 8, 28);
  next.shadowStrength = clamp(next.shadowStrength, 0, 100);
  next.interfaceScale = clamp(next.interfaceScale, 90, 110);
  if(!/^#[0-9a-f]{6}$/i.test(next.accentColor)) next.accentColor = DEFAULT_TRIPPYGRAM_APPEARANCE.accentColor;
  if(next.backgroundColor !== null && (typeof next.backgroundColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(next.backgroundColor))) next.backgroundColor = null;
  if(next.textColor !== null && (typeof next.textColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(next.textColor))) next.textColor = null;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or a full storage quota must not break the messenger.
  }

  applyTrippygramAppearance(next);
  return next;
}

export function resetTrippygramAppearance() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The defaults still apply for this session.
  }
  applyTrippygramAppearance(DEFAULT_TRIPPYGRAM_APPEARANCE);
  return {...DEFAULT_TRIPPYGRAM_APPEARANCE};
}

applyTrippygramAppearance();
