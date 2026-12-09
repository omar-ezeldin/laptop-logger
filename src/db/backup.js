import {
  clearAllData,
  getAllLaptops,
  getAllPhotos,
  getAllShops,
  getSettings,
  openDatabase,
  saveSettings,
} from './storage.js';
import { blobToDataUrl, dataUrlToBlob } from '../utils/imageProcessor.js';

export async function exportBackupPayload() {
  const [shops, laptops, photos] = await Promise.all([
    getAllShops(),
    getAllLaptops(),
    getAllPhotos(),
  ]);

  const serializedPhotos = await Promise.all(
    photos.map(async (photo) => ({
      id: photo.id,
      laptopId: photo.laptopId,
      mimeType: photo.mimeType || 'image/jpeg',
      caption: photo.caption || '',
      width: photo.width || 0,
      height: photo.height || 0,
      size: photo.size || photo.blob?.size || 0,
      createdAt: photo.createdAt || Date.now(),
      dataUrl: await blobToDataUrl(photo.blob),
      thumbDataUrl: await blobToDataUrl(photo.thumbBlob || photo.blob),
    }))
  );

  return {
    app: 'SpecLog',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: getSettings(),
    shops,
    laptops,
    photos: serializedPhotos,
  };
}

export async function exportBackupJson() {
  const payload = await exportBackupPayload();
  return JSON.stringify(payload, null, 2);
}

export function parseBackupFile(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (!data || typeof data !== 'object') {
    throw new Error('Backup file structure is empty or invalid.');
  }

  if (!Array.isArray(data.shops) || !Array.isArray(data.laptops)) {
    throw new Error('Backup file must contain shops and laptops lists.');
  }

  const photos = Array.isArray(data.photos) ? data.photos : [];

  return {
    app: data.app || 'SpecLog',
    version: data.version || 1,
    exportedAt: data.exportedAt || null,
    shopCount: data.shops.length,
    laptopCount: data.laptops.length,
    photoCount: photos.length,
    data: {
      settings: data.settings || {},
      shops: data.shops,
      laptops: data.laptops,
      photos,
    },
  };
}

export async function importBackupData(parsedData, mode = 'merge') {
  if (mode === 'replace') {
    await clearAllData();
  }

  const { shops, laptops, photos, settings } = parsedData;

  const decodedPhotos = await Promise.all(
    photos.map(async (p) => {
      const blob = await dataUrlToBlob(p.dataUrl);
      const thumbBlob = p.thumbDataUrl ? await dataUrlToBlob(p.thumbDataUrl) : blob;
      return {
        id: p.id,
        laptopId: p.laptopId,
        mimeType: p.mimeType || 'image/jpeg',
        caption: p.caption || '',
        width: p.width || 0,
        height: p.height || 0,
        size: p.size || blob?.size || 0,
        createdAt: p.createdAt || Date.now(),
        blob,
        thumbBlob,
      };
    })
  );

  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(['shops', 'laptops', 'photos'], 'readwrite');
    const shopStore = tx.objectStore('shops');
    const laptopStore = tx.objectStore('laptops');
    const photoStore = tx.objectStore('photos');

    for (const shop of shops) {
      if (shop && shop.id) {
        shopStore.put({
          ...shop,
          phones: Array.isArray(shop.phones) ? shop.phones : [],
        });
      }
    }

    for (const laptop of laptops) {
      if (laptop && laptop.id) {
        laptopStore.put({
          ...laptop,
          phones: Array.isArray(laptop.phones) ? laptop.phones : [],
          photoIds: Array.isArray(laptop.photoIds) ? laptop.photoIds : [],
          extras: Array.isArray(laptop.extras) ? laptop.extras : [],
          specs: { ...(laptop.specs || {}) },
        });
      }
    }

    for (const photo of decodedPhotos) {
      if (photo && photo.id && photo.blob) {
        photoStore.put(photo);
      }
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to import backup'));
    tx.onabort = () => reject(tx.error || new Error('Backup import aborted'));
  });

  if (settings && settings.defaultCurrency) {
    saveSettings({ defaultCurrency: settings.defaultCurrency });
  }
}
