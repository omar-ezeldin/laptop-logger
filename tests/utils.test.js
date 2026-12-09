import { describe, expect, it } from 'vitest';
import {
  buildLaptopInquiryMessage,
  buildWhatsAppUrl,
  getContactDisplayName,
  getContactSubtitle,
  getShopSalespeople,
  normalizePhoneKey,
  sanitizeTelHref,
} from '../src/utils/phoneUtils.js';
import {
  formatBytes,
  formatPrice,
  formatSpecSummary,
  getPopulatedSpecCells,
  getStockMeta,
  parseRamGb,
  parseStorageGb,
} from '../src/utils/formatters.js';
import { createEmptyLaptopDraft } from '../src/utils/specPresets.js';
import { getSettings } from '../src/db/storage.js';

describe('phoneUtils & shop salespeople', () => {
  it('sanitizes tel links preserving leading plus', () => {
    expect(sanitizeTelHref('+1 (555) 014-8200')).toBe('tel:+15550148200');
    expect(sanitizeTelHref('0100 123 4567')).toBe('tel:01001234567');
    expect(sanitizeTelHref('')).toBe('');
  });

  it('builds wa.me links stripping leading 00 and non-digits', () => {
    expect(buildWhatsAppUrl('+20 100 555 9999')).toBe('https://wa.me/201005559999');
    expect(buildWhatsAppUrl('0044 7700 900123')).toBe('https://wa.me/447700900123');
    const urlWithMsg = buildWhatsAppUrl('+15550148200', 'Hello!');
    expect(urlWithMsg).toBe('https://wa.me/15550148200?text=Hello!');
  });

  it('prefers salesmanName for display and WhatsApp inquiry greeting', () => {
    const contact = { salesmanName: 'Ahmed', label: 'Salesman', number: '+201001112222' };
    expect(getContactDisplayName(contact)).toBe('Ahmed');
    expect(getContactSubtitle(contact)).toBe('Salesman');

    const msg = buildLaptopInquiryMessage(
      {
        brand: 'Lenovo',
        model: 'Legion Slim 5',
        specs: { cpuFamily: 'Ryzen 7', cpuModel: '8845HS', ramSize: '16GB' },
      },
      'Apex Tech Hub',
      contact
    );
    expect(msg).toContain('Hi Ahmed,');
    expect(msg).toContain('Lenovo Legion Slim 5');
    expect(msg).toContain('Ryzen 7 8845HS');
    expect(msg).toContain('Apex Tech Hub');
  });

  it('falls back cleanly when salesmanName is absent', () => {
    expect(getContactDisplayName({ label: 'Shop Desk', number: '+201000001' })).toBe('Shop Desk');
    expect(getContactSubtitle({ label: 'Shop Desk', number: '+201000001' })).toBe('');
    expect(getContactDisplayName({ number: '+201000001' })).toBe('+201000001');
  });

  it('aggregates same-salesman laptop counts and distinct salesmen within a shop', () => {
    const shop = {
      id: 'shop-1',
      name: 'Tech Plaza',
      phones: [{ id: 's1', salesmanName: 'Reception', number: '+201000000001', label: 'Shop Desk', isWhatsApp: false }],
    };
    const laptops = [
      {
        id: 'l1',
        shopId: 'shop-1',
        phones: [{ id: 'p1', salesmanName: 'Youssef', number: '+201001112222', label: 'Salesman', isWhatsApp: true }],
      },
      {
        id: 'l2',
        shopId: 'shop-1',
        phones: [{ id: 'p2', salesmanName: 'Youssef', number: '+201001112222', label: 'Salesman', isWhatsApp: true }],
      },
      {
        id: 'l3',
        shopId: 'shop-1',
        phones: [{ id: 'p3', salesmanName: 'Omar', number: '+201009998888', label: 'Salesman', isWhatsApp: true }],
      },
    ];

    const people = getShopSalespeople(shop, laptops);
    expect(people).toHaveLength(3);
    expect(people.find((p) => p.salesmanName === 'Youssef')?.laptopCount).toBe(2);
    expect(people.find((p) => p.salesmanName === 'Omar')?.laptopCount).toBe(1);
    expect(people.find((p) => p.salesmanName === 'Reception')?.laptopCount).toBe(0);
  });

  it('normalizes phone keys', () => {
    expect(normalizePhoneKey('+20 (100) 123-4567')).toBe('201001234567');
  });
});

describe('formatters, EGP default & RAM specs', () => {
  it('defaults currency to EGP in settings and empty drafts while keeping all specs unset', () => {
    localStorage.clear();
    expect(getSettings().defaultCurrency).toBe('EGP');

    const draft = createEmptyLaptopDraft('shop-1');
    expect(draft.shopId).toBe('shop-1');
    expect(draft.currency).toBe('EGP');
    expect(draft.brand).toBe('');
    expect(draft.model).toBe('');
    expect(draft.price).toBe('');
    expect(draft.stockStatus).toBe('');
    expect(draft.warranty).toBe('');
    expect(draft.extras).toEqual([]);
    expect(draft.specs.ramConfig).toBe('');
    expect(draft.specs.ramSpeed).toBe('');
    for (const val of Object.values(draft.specs)) {
      expect(val).toBe('');
    }
  });

  it('returns null from getStockMeta when unset', () => {
    expect(getStockMeta('')).toBeNull();
    expect(getStockMeta(undefined)).toBeNull();
    expect(getStockMeta('in_stock')).toEqual({ id: 'in_stock', label: 'In Stock' });
  });

  it('includes ramConfig and ramSpeed in spec summary and populated spec cells', () => {
    expect(getPopulatedSpecCells({})).toEqual([]);
    expect(getPopulatedSpecCells({ ramSize: '16GB', ramConfig: 'On-board + 1 Slot', ramSpeed: '5600 MHz' })).toEqual([
      { key: 'ram', label: 'RAM', value: '16GB · 5600 MHz · On-board + 1 Slot' },
    ]);

    const emptySummary = formatSpecSummary({});
    expect(emptySummary.cpu).toBe('');
    expect(emptySummary.gpu).toBe('');
    expect(emptySummary.ram).toBe('');
    expect(emptySummary.ramConfig).toBe('');
    expect(emptySummary.ramSpeed).toBe('');
    expect(emptySummary.storage).toBe('');
    expect(emptySummary.display).toBe('');
  });

  it('formats prices cleanly defaulting to EGP', () => {
    expect(formatPrice(48500)).toBe('E£ 48,500');
    expect(formatPrice(1299, 'USD')).toBe('$1,299');
    expect(formatPrice(48500, 'EGP')).toBe('E£ 48,500');
    expect(formatPrice(null, 'EGP')).toBe('Price TBD');
  });

  it('parses RAM and storage values for sorting', () => {
    expect(parseRamGb('32GB')).toBe(32);
    expect(parseStorageGb('512GB')).toBe(512);
    expect(parseStorageGb('2TB')).toBe(2048);
  });

  it('builds full spec summaries including RAM speed and slot config', () => {
    const summary = formatSpecSummary({
      cpuFamily: 'Core Ultra 7',
      cpuModel: '155H',
      gpu: 'RTX 4060',
      gpuVram: '8GB',
      ramSize: '16GB',
      ramType: 'DDR5',
      ramSpeed: '5600 MHz',
      ramConfig: '2 Slots',
      storageSize: '1TB',
      storageType: 'NVMe Gen4',
      screenSize: '16"',
      screenPanel: 'OLED',
      screenRefresh: '120Hz',
    });
    expect(summary.cpu).toBe('Core Ultra 7 155H');
    expect(summary.gpu).toBe('RTX 4060 8GB');
    expect(summary.ram).toBe('16GB DDR5 · 5600 MHz · 2 Slots');
    expect(summary.display).toBe('16" OLED 120Hz');
  });

  it('formats byte sizes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.00 MB');
  });
});
