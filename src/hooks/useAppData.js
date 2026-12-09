import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  clearAllData,
  deleteLaptop,
  deletePhoto,
  deleteShop,
  getAllLaptops,
  getAllPhotos,
  getAllShops,
  getSettings,
  saveLaptop,
  savePhoto,
  saveSettings,
  saveShop,
} from '../db/storage.js';
import { importBackupData } from '../db/backup.js';
import { seedDemoTrip } from '../db/demoData.js';
import { generateId } from '../utils/formatters.js';

export function useAppData() {
  const [shops, setShops] = useState([]);
  const [laptops, setLaptops] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [defaultCurrency, setDefaultCurrencyState] = useState(() => getSettings().defaultCurrency);

  const reload = useCallback(async () => {
    try {
      setError('');
      const [nextShops, nextLaptops, nextPhotos] = await Promise.all([
        getAllShops(),
        getAllLaptops(),
        getAllPhotos(),
      ]);
      setShops(nextShops);
      setLaptops(nextLaptops);
      setPhotos(nextPhotos);
    } catch (err) {
      setError(err?.message || 'Unable to load local storage database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const setDefaultCurrency = useCallback((currency) => {
    setDefaultCurrencyState(currency);
    saveSettings({ defaultCurrency: currency });
  }, []);

  const createOrUpdateShop = useCallback(
    async (shopInput) => {
      const record = await saveShop({
        ...shopInput,
        id: shopInput.id || generateId(),
      });
      await reload();
      return record;
    },
    [reload]
  );

  const removeShop = useCallback(
    async (shopId, { cascade = true } = {}) => {
      await deleteShop(shopId, { cascade });
      await reload();
    },
    [reload]
  );

  const createOrUpdateLaptop = useCallback(
    async (laptopInput, { pendingPhotos = [], removedPhotoIds = [], updatedCaptions = {} } = {}) => {
      const laptopId = laptopInput.id || generateId();

      for (const removeId of removedPhotoIds) {
        await deletePhoto(removeId);
      }

      const existingIds = (laptopInput.photoIds || []).filter((id) => !removedPhotoIds.includes(id));

      // Update captions on existing photos when changed
      for (const photoId of existingIds) {
        if (Object.prototype.hasOwnProperty.call(updatedCaptions, photoId)) {
          const existing = photos.find((p) => p.id === photoId);
          if (existing && existing.caption !== updatedCaptions[photoId]) {
            await savePhoto({
              ...existing,
              caption: updatedCaptions[photoId],
            });
          }
        }
      }

      const newlySavedIds = [];
      for (const pending of pendingPhotos) {
        const photoId = pending.id || generateId();
        await savePhoto({
          id: photoId,
          laptopId,
          blob: pending.blob,
          thumbBlob: pending.thumbBlob,
          mimeType: pending.mimeType || 'image/jpeg',
          caption: pending.caption || '',
          width: pending.width || 0,
          height: pending.height || 0,
          size: pending.blob?.size || 0,
        });
        newlySavedIds.push(photoId);
      }

      const mergedPhotoIds = [...existingIds, ...newlySavedIds];
      const coverId = laptopInput.coverPhotoId;
      let orderedPhotoIds = mergedPhotoIds;
      if (coverId && mergedPhotoIds.includes(coverId)) {
        orderedPhotoIds = [coverId, ...mergedPhotoIds.filter((id) => id !== coverId)];
      }

      const { coverPhotoId, ...cleanLaptopInput } = laptopInput;

      const saved = await saveLaptop({
        ...cleanLaptopInput,
        id: laptopId,
        photoIds: orderedPhotoIds,
      });

      if (saved.currency) {
        setDefaultCurrency(saved.currency);
      }

      await reload();
      return saved;
    },
    [photos, reload, setDefaultCurrency]
  );

  const duplicateLaptop = useCallback(
    async (sourceLaptop) => {
      const newId = generateId();
      const copy = {
        ...sourceLaptop,
        id: newId,
        model: `${sourceLaptop.model} (Alt Config)`,
        photoIds: [],
        shortlisted: false,
        phones: (sourceLaptop.phones || []).map((p) => ({ ...p, id: generateId() })),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      const saved = await saveLaptop(copy);
      await reload();
      return saved;
    },
    [reload]
  );

  const toggleShortlist = useCallback(
    async (laptop) => {
      await saveLaptop({
        ...laptop,
        shortlisted: !laptop.shortlisted,
      });
      await reload();
    },
    [reload]
  );

  const removeLaptop = useCallback(
    async (laptopId) => {
      await deleteLaptop(laptopId);
      await reload();
    },
    [reload]
  );

  const loadDemoData = useCallback(async () => {
    await seedDemoTrip();
    await reload();
  }, [reload]);

  const importBackup = useCallback(
    async (parsedData, mode) => {
      await importBackupData(parsedData, mode);
      setDefaultCurrencyState(getSettings().defaultCurrency);
      await reload();
    },
    [reload]
  );

  const resetAllData = useCallback(async () => {
    await clearAllData();
    await reload();
  }, [reload]);

  const storageStats = useMemo(() => {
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
  }, [shops.length, laptops.length, photos]);

  return {
    shops,
    laptops,
    photos,
    loading,
    error,
    defaultCurrency,
    storageStats,
    reload,
    setDefaultCurrency,
    createOrUpdateShop,
    removeShop,
    createOrUpdateLaptop,
    duplicateLaptop,
    toggleShortlist,
    removeLaptop,
    loadDemoData,
    importBackup,
    resetAllData,
  };
}
