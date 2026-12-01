export type TrippygramAssetKind = 'sound' | 'icon' | 'font';

export type TrippygramAsset = {
  id: string;
  name: string;
  kind: TrippygramAssetKind;
  size: number;
  type: string;
  addedAt: number;
};

type StoredAsset = TrippygramAsset & {blob: Blob};

const DATABASE_NAME = 'trippygram-assets';
const STORE_NAME = 'assets';
const ACTIVE_FONT_KEY = 'trippygram.active-font.v1';
let activeFontFace: FontFace | undefined;
let activeFontUrl: string | undefined;

const RULES: Record<TrippygramAssetKind, {extensions: string[]; mime: string[]; maxSize: number}> = {
  sound: {
    extensions: ['mp3', 'ogg', 'wav', 'm4a', 'aac', 'webm'],
    mime: ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/webm', 'application/octet-stream'],
    maxSize: 5 * 1024 * 1024
  },
  icon: {
    extensions: ['png', 'webp', 'ico'],
    mime: ['image/png', 'image/webp', 'image/x-icon', 'image/vnd.microsoft.icon', 'application/octet-stream'],
    maxSize: 1 * 1024 * 1024
  },
  font: {
    extensions: ['woff2', 'woff', 'ttf', 'otf'],
    mime: ['font/woff2', 'font/woff', 'font/ttf', 'font/otf', 'application/font-woff', 'application/x-font-ttf', 'application/x-font-opentype', 'font/sfnt', 'application/octet-stream'],
    maxSize: 3 * 1024 * 1024
  }
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if(typeof indexedDB === 'undefined') {
      reject(new Error('Local asset storage is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if(!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {keyPath: 'id'});
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open asset storage.'));
  });
}

function extensionOf(name: string) {
  return name.split('.').pop()?.toLowerCase() || '';
}

export function validateTrippygramAsset(file: File, kind: TrippygramAssetKind) {
  const rule = RULES[kind];
  const extension = extensionOf(file.name);
  if(!rule.extensions.includes(extension)) return 'Unsupported file format.';
  if(file.size <= 0 || file.size > rule.maxSize) return `File must be smaller than ${Math.round(rule.maxSize / 1024 / 1024)} MB.`;
  if(file.type && !rule.mime.includes(file.type.toLowerCase())) return 'The file type does not match the selected resource category.';
  return undefined;
}

export async function getTrippygramAsset(id: string): Promise<StoredAsset | undefined> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id);
    request.onsuccess = () => {
      database.close();
      resolve(request.result as StoredAsset | undefined);
    };
    request.onerror = () => {
      database.close();
      reject(request.error || new Error('Could not read this asset.'));
    };
  });
}

export async function applyTrippygramFont(id: string) {
  const asset = await getTrippygramAsset(id);
  if(!asset || asset.kind !== 'font') throw new Error('Choose an imported font file.');

  const family = `TRIPPYGRAM_${id.replace(/[^a-z0-9]/gi, '')}`;
  const url = URL.createObjectURL(asset.blob);
  const font = new FontFace(family, `url("${url}")`);
  try {
    await font.load();
    if(activeFontFace) document.fonts.delete(activeFontFace);
    if(activeFontUrl) URL.revokeObjectURL(activeFontUrl);
    document.fonts.add(font);
    document.documentElement.style.setProperty('--font-regular', `${family}, system-ui, sans-serif`);
    activeFontFace = font;
    activeFontUrl = url;
    try {
      localStorage.setItem(ACTIVE_FONT_KEY, id);
    } catch {
      // The selected font remains active for this session if storage is blocked.
    }
  } catch(error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function resetTrippygramFont() {
  if(activeFontFace) document.fonts.delete(activeFontFace);
  if(activeFontUrl) URL.revokeObjectURL(activeFontUrl);
  activeFontFace = undefined;
  activeFontUrl = undefined;
  document.documentElement.style.removeProperty('--font-regular');
  try {
    localStorage.removeItem(ACTIVE_FONT_KEY);
  } catch {
    // The default font remains available.
  }
}

export async function restoreTrippygramFont() {
  try {
    const id = localStorage.getItem(ACTIVE_FONT_KEY);
    if(id) await applyTrippygramFont(id);
  } catch {
    resetTrippygramFont();
  }
}

export async function listTrippygramAssets(): Promise<TrippygramAsset[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll();
    request.onsuccess = () => {
      database.close();
      resolve((request.result as StoredAsset[]).map(({blob: _blob, ...asset}) => asset).sort((a, b) => b.addedAt - a.addedAt));
    };
    request.onerror = () => {
      database.close();
      reject(request.error || new Error('Could not read saved assets.'));
    };
  });
}

export async function saveTrippygramAsset(file: File, kind: TrippygramAssetKind): Promise<TrippygramAsset[]> {
  const validationError = validateTrippygramAsset(file, kind);
  if(validationError) throw new Error(validationError);

  const existingAssets = await listTrippygramAssets();
  const totalSize = existingAssets.reduce((total, asset) => total + asset.size, 0);
  if(totalSize + file.size > 25 * 1024 * 1024) {
    throw new Error('The local resource library is limited to 25 MB.');
  }

  const database = await openDatabase();
  const id = `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put({
      id,
      name: file.name,
      kind,
      size: file.size,
      type: file.type,
      addedAt: Date.now(),
      blob: file
    } satisfies StoredAsset);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Could not save this asset.'));
    transaction.onabort = () => reject(transaction.error || new Error('Asset save was cancelled.'));
  });
  database.close();
  return listTrippygramAssets();
}

export async function deleteTrippygramAsset(id: string): Promise<TrippygramAsset[]> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Could not delete this asset.'));
  });
  database.close();
  return listTrippygramAssets();
}
