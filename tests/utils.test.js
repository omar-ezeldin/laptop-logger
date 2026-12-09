import { describe, expect, it } from 'vitest';
import {
  buildLaptopInquiryMessage,
  buildWhatsAppUrl,
  getContactDisplayName,
  getContactSubtitle,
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

describe('phoneUtils', () => {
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
    const contact = { salesmanName: 'Ahmed', label: 'Salesman', number: '+15550148200' };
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
    expect(getContactDisplayName({ label: 'Shop Desk', number: '+15550001' })).toBe('Shop Desk');
    expect(getContactSubtitle({ label: 'Shop Desk', number: '+15550001' })).toBe('');
    expect(getContactDisplayName({ number: '+15550001' })).toBe('+15550001');
  });

  it('normalizes phone keys', () => {
    expect(normalizePhoneKey('+1 (555) 123-4567')).toBe('15551234567');
  });
});

describe('formatters & presets', () => {
  it('starts createEmptyLaptopDraft with all specs, stock, warranty, and extras unset', () => {
    const draft = createEmptyLaptopDraft('shop-1', 'EGP');
    expect(draft.shopId).toBe('shop-1');
    expect(draft.currency).toBe('EGP');
    expect(draft.brand).toBe('');
    expect(draft.model).toBe('');
    expect(draft.price).toBe('');
    expect(draft.stockStatus).toBe('');
    expect(draft.warranty).toBe('');
    expect(draft.extras).toEqual([]);
    for (const val of Object.values(draft.specs)) {
      expect(val).toBe('');
    }
  });

  it('returns null from getStockMeta when unset', () => {
    expect(getStockMeta('')).toBeNull();
    expect(getStockMeta(undefined)).toBeNull();
    expect(getStockMeta('in_stock')).toEqual({ id: 'in_stock', label: 'In Stock' });
  });

  it('returns only populated spec cells and empty strings for unset summary fields', () => {
    expect(getPopulatedSpecCells({})).toEqual([]);
    expect(getPopulatedSpecCells({ ramSize: '32GB' })).toEqual([
      { key: 'ram', label: 'RAM', value: '32GB' },
    ]);

    const emptySummary = formatSpecSummary({});
    expect(emptySummary.cpu).toBe('');
    expect(emptySummary.gpu).toBe('');
    expect(emptySummary.ram).toBe('');
    expect(emptySummary.storage).toBe('');
    expect(emptySummary.display).toBe('');
  });

  it('formats prices cleanly across currencies', () => {
    expect(formatPrice(1299, 'USD')).toBe('$1,299');
    expect(formatPrice(48500, 'EGP')).toBe('E£ 48,500');
    expect(formatPrice(null, 'USD')).toBe('Price TBD');
  });

  it('parses RAM and storage values for sorting', () => {
    expect(parseRamGb('32GB')).toBe(32);
    expect(parseStorageGb('512GB')).toBe(512);
    expect(parseStorageGb('2TB')).toBe(2048);
  });

  it('builds spec summaries when fields are set', () => {
    const summary = formatSpecSummary({
      cpuFamily: 'Core Ultra 7',
      cpuModel: '155H',
      gpu: 'RTX 4060',
      gpuVram: '8GB',
      ramSize: '16GB',
      ramType: 'DDR5',
      storageSize: '1TB',
      storageType: 'NVMe Gen4',
      screenSize: '16"',
      screenPanel: 'OLED',
      screenRefresh: '120Hz',
    });
    expect(summary.cpu).toBe('Core Ultra 7 155H');
    expect(summary.gpu).toBe('RTX 4060 8GB');
    expect(summary.display).toBe('16" OLED 120Hz');
  });

  it('formats byte sizes', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.00 MB');
  });
});
