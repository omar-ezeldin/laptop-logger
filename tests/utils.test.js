import { describe, expect, it } from 'vitest';
import {
  buildLaptopInquiryMessage,
  buildWhatsAppUrl,
  normalizePhoneKey,
  sanitizeTelHref,
} from '../src/utils/phoneUtils.js';
import {
  formatBytes,
  formatPrice,
  formatSpecSummary,
  parseRamGb,
  parseStorageGb,
} from '../src/utils/formatters.js';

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

  it('creates laptop inquiry message including specs and shop', () => {
    const msg = buildLaptopInquiryMessage(
      {
        brand: 'Lenovo',
        model: 'Legion Slim 5',
        specs: { cpuFamily: 'Ryzen 7', cpuModel: '8845HS', ramSize: '16GB' },
      },
      'Apex Tech Hub'
    );
    expect(msg).toContain('Lenovo Legion Slim 5');
    expect(msg).toContain('Ryzen 7 8845HS');
    expect(msg).toContain('Apex Tech Hub');
  });

  it('normalizes phone keys', () => {
    expect(normalizePhoneKey('+1 (555) 123-4567')).toBe('15551234567');
  });
});

describe('formatters', () => {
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

  it('builds spec summaries', () => {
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
