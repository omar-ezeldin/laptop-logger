const DB_NAME = 'laptop-logger-db';
const DB_VERSION = 1;
const SETTINGS_KEY = 'laptop_logger_settings_v2';

let dbPromise = null;

export function resetDbConnectionCache() {
  dbPromise = null;
}

export function openDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('shops')) {
        db.createObjectStore('shops', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('laptops')) {
        const laptopStore = db.createObjectStore('laptops', { keyPath: 'id' });
        laptopStore.createIndex('byShopId', 'shopId', { unique: false });
      }
      if (!db.objectStoreNames.contains('photos')) {
        const photoStore = db.createObjectStore('photos', { keyPath: 'id' });
        photoStore.createIndex('byLaptopId', 'laptopId', { unique: false });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function runRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
  });
}

function waitForTransaction(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

export async function getAllShops() {
  const db = await openDatabase();
  const tx = db.transaction('shops', 'readonly');
  const rows = await runRequest(tx.objectStore('shops').getAll());
  return (rows || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function saveShop(shop) {
  const db = await openDatabase();
  const now = Date.now();
  const record = {
    ...shop,
    phones: Array.isArray(shop.phones) ? shop.phones : [],
    createdAt: shop.createdAt || now,
    updatedAt: now,
  };
  const tx = db.transaction('shops', 'readwrite');
  tx.objectStore('shops').put(record);
  await waitForTransaction(tx);
  return record;
}

export async function getAllLaptops() {
  const db = await openDatabase();
  const tx = db.transaction('laptops', 'readonly');
  const rows = await runRequest(tx.objectStore('laptops').getAll());
  return (rows || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function getLaptopsByShop(shopId) {
  const db = await openDatabase();
  const tx = db.transaction('laptops', 'readonly');
  const index = tx.objectStore('laptops').index('byShopId');
  const rows = await runRequest(index.getAll(shopId));
  return (rows || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function saveLaptop(laptop) {
  const db = await openDatabase();
  const now = Date.now();
  const record = {
    ...laptop,
    phones: Array.isArray(laptop.phones) ? laptop.phones : [],
    photoIds: Array.isArray(laptop.photoIds) ? laptop.photoIds : [],
    extras: Array.isArray(laptop.extras) ? laptop.extras : [],
    specs: { ...(laptop.specs || {}) },
    createdAt: laptop.createdAt || now,
    updatedAt: now,
  };
  const tx = db.transaction('laptops', 'readwrite');
  tx.objectStore('laptops').put(record);
  await waitForTransaction(tx);
  return record;
}

export async function deleteLaptop(laptopId) {
  const db = await openDatabase();
  const tx = db.transaction(['laptops', 'photos'], 'readwrite');
  const laptopStore = tx.objectStore('laptops');
  const photoStore = tx.objectStore('photos');
  const photoIndex = photoStore.index('byLaptopId');

  const photos = await runRequest(photoIndex.getAll(laptopId));
  for (const photo of photos || []) {
    photoStore.delete(photo.id);
  }
  laptopStore.delete(laptopId);
  await waitForTransaction(tx);
}

export async function deleteShop(shopId, { cascade = true } = {}) {
  const db = await openDatabase();
  const tx = db.transaction(['shops', 'laptops', 'photos'], 'readwrite');
  const shopStore = tx.objectStore('shops');
  const laptopStore = tx.objectStore('laptops');
  const photoStore = tx.objectStore('photos');
  const laptopIndex = laptopStore.index('byShopId');
  const photoIndex = photoStore.index('byLaptopId');

  const laptops = await runRequest(laptopIndex.getAll(shopId));

  if (cascade) {
    for (const laptop of laptops || []) {
      const photos = await runRequest(photoIndex.getAll(laptop.id));
      for (const photo of photos || []) {
        photoStore.delete(photo.id);
      }
      laptopStore.delete(laptop.id);
    }
  } else {
    for (const laptop of laptops || []) {
      laptopStore.put({ ...laptop, shopId: '', updatedAt: Date.now() });
    }
  }

  shopStore.delete(shopId);
  await waitForTransaction(tx);
}

export async function savePhoto(photoRecord) {
  const db = await openDatabase();
  const now = Date.now();
  const record = {
    ...photoRecord,
    size: photoRecord.size || photoRecord.blob?.size || 0,
    createdAt: photoRecord.createdAt || now,
  };
  const tx = db.transaction('photos', 'readwrite');
  tx.objectStore('photos').put(record);
  await waitForTransaction(tx);
  return record;
}

export async function getPhoto(photoId) {
  if (!photoId) return null;
  const db = await openDatabase();
  const tx = db.transaction('photos', 'readonly');
  return runRequest(tx.objectStore('photos').get(photoId));
}

export async function getPhotosForLaptop(laptopId) {
  if (!laptopId) return [];
  const db = await openDatabase();
  const tx = db.transaction('photos', 'readonly');
  const index = tx.objectStore('photos').index('byLaptopId');
  const rows = await runRequest(index.getAll(laptopId));
  return (rows || []).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

export async function getAllPhotos() {
  const db = await openDatabase();
  const tx = db.transaction('photos', 'readonly');
  const rows = await runRequest(tx.objectStore('photos').getAll());
  return rows || [];
}

export async function deletePhoto(photoId) {
  const db = await openDatabase();
  const tx = db.transaction('photos', 'readwrite');
  tx.objectStore('photos').delete(photoId);
  await waitForTransaction(tx);
}

export async function getStorageStats() {
  const [shops, laptops, photos] = await Promise.all([
    getAllShops(),
    getAllLaptops(),
    getAllPhotos(),
  ]);
  const photoBytes = photos.reduce(
    (sum, p) => sum + (p.size || p.blob?.size || 0) + (p.thumbBlob?.size || 0),
    0
  );
  return {
    shopCount: shops.length,
    laptopCount: laptops.length,
    photoCount: photos.length,
    photoBytes,
  };
}

export async function clearAllData() {
  const db = await openDatabase();
  const tx = db.transaction(['shops', 'laptops', 'photos'], 'readwrite');
  tx.objectStore('shops').clear();
  tx.objectStore('laptops').clear();
  tx.objectStore('photos').clear();
  await waitForTransaction(tx);
}

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { defaultCurrency: 'EGP' };
    const parsed = JSON.parse(raw);
    return {
      defaultCurrency: parsed.defaultCurrency || 'EGP',
    };
  } catch {
    return { defaultCurrency: 'EGP' };
  }
}

export function saveSettings(patch) {
  const next = { ...getSettings(), ...patch };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private mode issues for non-critical settings
  }
  return next;
}
