export type TrippygramNavigationItem = 'chats' | 'contacts' | 'calls' | 'profile';

export type TrippygramNavigationSettings = {
  order: TrippygramNavigationItem[];
  visible: Record<TrippygramNavigationItem, boolean>;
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
  }
};

export function getTrippygramNavigationSettings(): TrippygramNavigationSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if(!saved || typeof saved !== 'object') return {
      order: [...DEFAULT_SETTINGS.order],
      visible: {...DEFAULT_SETTINGS.visible}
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
    return {order, visible};
  } catch {
    return {order: [...DEFAULT_SETTINGS.order], visible: {...DEFAULT_SETTINGS.visible}};
  }
}

export function updateTrippygramNavigationSettings(
  patch: {order?: TrippygramNavigationItem[]; visible?: Partial<Record<TrippygramNavigationItem, boolean>>}
) {
  const current = getTrippygramNavigationSettings();
  const next = {
    order: patch.order ? [...patch.order] : current.order,
    visible: {...current.visible, ...patch.visible}
  };
  const order = next.order.filter((item, index, list) =>
    TRIPPYGRAM_NAVIGATION_ITEMS.includes(item) && list.indexOf(item) === index
  );
  for(const item of TRIPPYGRAM_NAVIGATION_ITEMS) if(!order.includes(item)) order.push(item);
  next.order = order;
  next.visible.chats = true;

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
  return {
    order: [...DEFAULT_SETTINGS.order],
    visible: {...DEFAULT_SETTINGS.visible}
  };
}
