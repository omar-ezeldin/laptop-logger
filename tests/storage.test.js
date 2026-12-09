import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAllData,
  deleteLaptop,
  deleteShop,
  getAllLaptops,
  getAllPhotos,
  getAllShops,
  getLaptopsByShop,
  getPhoto,
  getPhotosForLaptop,
  saveLaptop,
  savePhoto,
  saveShop,
} from '../src/db/storage.js';
import { exportBackupJson, importBackupData, parseBackupFile } from '../src/db/backup.js';

describe('IndexedDB storage & backup', () => {
  beforeEach(async () => {
    await clearAllData();
    localStorage.clear();
  });

  it('stores multiple laptops per shop and multiple phones per laptop', async () => {
    await saveShop({
      id: 'shop-1',
      name: 'Apex Tech Hub',
      location: 'Floor 2, Unit B14',
      phones: [{ id: 'sp-1', number: '+15550001111', label: 'Desk', isWhatsApp: true }],
    });

    await saveLaptop({
      id: 'lap-1',
      shopId: 'shop-1',
      brand: 'Lenovo',
      model: 'Legion Slim 5',
      price: 1349,
      currency: 'USD',
      stockStatus: 'in_stock',
      specs: { cpuFamily: 'Ryzen 7', ramSize: '16GB', gpu: 'RTX 4060' },
      phones: [
        { id: 'p-1', number: '+15551112222', label: 'Karim', isWhatsApp: true },
        { id: 'p-2', number: '+15550001111', label: 'Desk', isWhatsApp: false },
      ],
      photoIds: ['ph-1'],
    });

    await saveLaptop({
      id: 'lap-2',
      shopId: 'shop-1',
      brand: 'ASUS',
      model: 'Zenbook 14 OLED',
      price: 1099,
      currency: 'USD',
      stockStatus: 'last_unit',
      specs: { cpuFamily: 'Core Ultra 7', ramSize: '16GB', gpu: 'Intel Arc' },
      phones: [{ id: 'p-3', number: '+15553334444', label: 'Sara', isWhatsApp: true }],
      photoIds: [],
    });

    const shops = await getAllShops();
    expect(shops).toHaveLength(1);

    const shopLaptops = await getLaptopsByShop('shop-1');
    expect(shopLaptops).toHaveLength(2);
    expect(shopLaptops.find((l) => l.id === 'lap-1').phones).toHaveLength(2);
  });

  it('saves, queries, and cascades photo deletion with laptop and shop deletion', async () => {
    await saveShop({ id: 'shop-a', name: 'Shop A', location: '', phones: [] });
    await saveLaptop({
      id: 'lap-a',
      shopId: 'shop-a',
      brand: 'HP',
      model: 'Victus 16',
      photoIds: ['photo-a'],
      phones: [],
    });
    const fakeBlob = new Blob(['jpeg-bytes-here'], { type: 'image/jpeg' });
    await savePhoto({
      id: 'photo-a',
      laptopId: 'lap-a',
      blob: fakeBlob,
      thumbBlob: fakeBlob,
      mimeType: 'image/jpeg',
      caption: 'Price Tag',
    });

    expect(await getPhotosForLaptop('lap-a')).toHaveLength(1);
    const loadedPhoto = await getPhoto('photo-a');
    expect(loadedPhoto.caption).toBe('Price Tag');

    await deleteLaptop('lap-a');
    expect(await getAllLaptops()).toHaveLength(0);
    expect(await getAllPhotos()).toHaveLength(0);

    await saveLaptop({
      id: 'lap-b',
      shopId: 'shop-a',
      brand: 'Dell',
      model: 'XPS 14',
      photoIds: ['photo-b'],
      phones: [],
    });
    await savePhoto({
      id: 'photo-b',
      laptopId: 'lap-b',
      blob: fakeBlob,
      thumbBlob: fakeBlob,
      mimeType: 'image/jpeg',
      caption: 'Front',
    });

    await deleteShop('shop-a', { cascade: true });
    expect(await getAllShops()).toHaveLength(0);
    expect(await getAllLaptops()).toHaveLength(0);
    expect(await getAllPhotos()).toHaveLength(0);
  });

  it('exports and imports JSON backup in replace and merge modes including photo blobs', async () => {
    await saveShop({ id: 's1', name: 'Metro Store', location: 'Downtown', phones: [] });
    await saveLaptop({
      id: 'l1',
      shopId: 's1',
      brand: 'Apple',
      model: 'MacBook Air 15',
      price: 1420,
      currency: 'USD',
      specs: { cpuFamily: 'Apple M3', ramSize: '16GB' },
      phones: [{ id: 'ph1', number: '+15559990000', label: 'Desk', isWhatsApp: true }],
      photoIds: ['img1'],
    });
    const sampleBlob = new Blob(['sample-image-payload'], { type: 'image/jpeg' });
    await savePhoto({
      id: 'img1',
      laptopId: 'l1',
      blob: sampleBlob,
      thumbBlob: sampleBlob,
      mimeType: 'image/jpeg',
      caption: 'Sealed Box',
    });

    const json = await exportBackupJson();
    const preview = parseBackupFile(json);
    expect(preview.shopCount).toBe(1);
    expect(preview.laptopCount).toBe(1);
    expect(preview.photoCount).toBe(1);

    // Wipe and restore via replace
    await clearAllData();
    await importBackupData(preview.data, 'replace');
    expect(await getAllShops()).toHaveLength(1);
    expect(await getAllLaptops()).toHaveLength(1);
    const restoredPhotos = await getAllPhotos();
    expect(restoredPhotos).toHaveLength(1);
    expect(restoredPhotos[0].caption).toBe('Sealed Box');
    expect(restoredPhotos[0].blob.size).toBe(sampleBlob.size);

    // Add another shop locally and merge previous backup without wiping the new shop
    await saveShop({ id: 's2', name: 'New Extra Shop', location: '', phones: [] });
    await importBackupData(preview.data, 'merge');
    expect(await getAllShops()).toHaveLength(2);
  });

  it('persists partial laptop with RAM config/speed, unset stock, and salesmanName across backup round-trip', async () => {
    await saveShop({ id: 'qs-1', name: 'QuickShop', location: '', phones: [] });
    await saveLaptop({
      id: 'partial-1',
      shopId: 'qs-1',
      brand: 'Lenovo',
      model: 'Legion',
      price: 48500,
      currency: 'EGP',
      stockStatus: '',
      warranty: '',
      extras: [],
      specs: { ramSize: '16GB', ramConfig: 'On-board + 1 Slot', ramSpeed: '5600 MHz' },
      phones: [
        {
          id: 'c-1',
          salesmanName: 'Ahmed',
          number: '+201007788999',
          label: 'Salesman',
          isWhatsApp: true,
        },
      ],
      photoIds: [],
    });

    const json = await exportBackupJson();
    const preview = parseBackupFile(json);
    await clearAllData();
    await importBackupData(preview.data, 'replace');

    const restored = await getAllLaptops();
    expect(restored).toHaveLength(1);
    expect(restored[0].currency).toBe('EGP');
    expect(restored[0].stockStatus).toBe('');
    expect(restored[0].specs).toEqual({
      ramSize: '16GB',
      ramConfig: 'On-board + 1 Slot',
      ramSpeed: '5600 MHz',
    });
    expect(restored[0].phones[0].salesmanName).toBe('Ahmed');
    expect(restored[0].phones[0].number).toBe('+201007788999');
  });
});
