export type TrippygramNavigationItem = 'chats' | 'contacts' | 'calls' | 'profile';

export type TrippygramNavigationSettings = {
  order: TrippygramNavigationItem[];
  visible: Record<TrippygramNavigationItem, boolean>;
  iconSize: number;
  customIcons: Partial<Record<TrippygramNavigationItem, string>>;
};

export const TRIPPYGRAM_NAVIGATION_ITEMS: TrippygramNavigationItem[] = [
  'chats',
  'contacts',
  'calls',
  'profile'
];

const STORAGE_KEY = 'trippygram.navigation.v1';

const DEFAULT_SETTINGS: TrippygramNavigationSettings = {
  order: [...TRIPPYGRAM_NAVIGATION_ITEMS],
  visible: {
    chats: true,
    contacts: true,
    calls: true,
    profile: true
  },
  iconSize: 22,
  customIcons: {}
};

export function getTrippygramNavigationSettings(): TrippygramNavigationSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if(!saved || typeof saved !== 'object') return {
      order: [...DEFAULT_SETTINGS.order],
      visible: {...DEFAULT_SETTINGS.visible},
      iconSize: DEFAULT_SETTINGS.iconSize,
      customIcons: {}
    };

    const order = Array.isArray(saved.order)
      ? saved.order.filter((item: unknown): item is TrippygramNavigationItem =>
          TRIPPYGRAM_NAVIGATION_ITEMS.includes(item as TrippygramNavigationItem))
      : [];
    for(const item of TRIPPYGRAM_NAVIGATION_ITEMS) if(!order.includes(item)) order.push(item);

    const visible = {...DEFAULT_SETTINGS.visible};
    if(saved.visible && typeof saved.visible === 'object') {
      for(const item of TRIPPYGRAM_NAVIGATION_ITEMS) {
        if(typeof saved.visible[item] === 'boolean') visible[item] = saved.visible[item];
      }
    }
    visible.chats = true;
    const iconSize = Number.isFinite(Number(saved.iconSize)) ? Math.min(30, Math.max(16, Number(saved.iconSize))) : DEFAULT_SETTINGS.iconSize;
    const customIcons: Partial<Record<TrippygramNavigationItem, string>> = {};
    if(saved.customIcons && typeof saved.customIcons === 'object') {
      for(const item of TRIPPYGRAM_NAVIGATION_ITEMS) {
        if(typeof saved.customIcons[item] === 'string') customIcons[item] = saved.customIcons[item];
      }
    }
    return {order, visible, iconSize, customIcons};
  } catch {
    return {order: [...DEFAULT_SETTINGS.order], visible: {...DEFAULT_SETTINGS.visible}, iconSize: DEFAULT_SETTINGS.iconSize, customIcons: {}};
  }
}

export function updateTrippygramNavigationSettings(
  patch: {order?: TrippygramNavigationItem[]; visible?: Partial<Record<TrippygramNavigationItem, boolean>>; iconSize?: number; customIcons?: Partial<Record<TrippygramNavigationItem, string | null>>}
) {
  const current = getTrippygramNavigationSettings();
  const next = {
    order: patch.order ? [...patch.order] : current.order,
    visible: {...current.visible, ...patch.visible},
    iconSize: patch.iconSize === undefined || !Number.isFinite(Number(patch.iconSize)) ? current.iconSize : Math.min(30, Math.max(16, Number(patch.iconSize))),
    customIcons: {...current.customIcons}
  };
  if(patch.customIcons) {
    for(const item of TRIPPYGRAM_NAVIGATION_ITEMS) {
      const iconId = patch.customIcons[item];
      if(iconId === null || iconId === '') delete next.customIcons[item];
      else if(typeof iconId === 'string' && iconId.length <= 128) next.customIcons[item] = iconId;
    }
  }
  const order = next.order.filter((item, index, list) =>
    TRIPPYGRAM_NAVIGATION_ITEMS.includes(item) && list.indexOf(item) === index
  );
  for(const item of TRIPPYGRAM_NAVIGATION_ITEMS) if(!order.includes(item)) order.push(item);
  next.order = order;
  next.visible.chats = true;
  document.documentElement.style.setProperty('--trippygram-nav-icon-size', `${next.iconSize}px`);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Navigation remains usable with the in-memory defaults.
  }
  window.dispatchEvent(new Event('trippygram-navigation-update'));
  return next;
}

export function resetTrippygramNavigationSettings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // The default navigation remains available for this session.
  }
  window.dispatchEvent(new Event('trippygram-navigation-update'));
  document.documentElement.style.setProperty('--trippygram-nav-icon-size', `${DEFAULT_SETTINGS.iconSize}px`);
  return {
    order: [...DEFAULT_SETTINGS.order],
    visible: {...DEFAULT_SETTINGS.visible},
    iconSize: DEFAULT_SETTINGS.iconSize,
    customIcons: {}
  };
}
