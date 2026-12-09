import { CURRENCIES, STOCK_STATUSES } from './specPresets.js';

export function getCurrencyMeta(code) {
  return CURRENCIES.find((c) => c.code === code) || { code: code || 'USD', symbol: code || '$' };
}

export function formatPrice(price, currency = 'USD') {
  if (price === null || price === undefined || price === '') return 'Price TBD';
  const num = Number(price);
  if (!Number.isFinite(num)) return 'Price TBD';
  const meta = getCurrencyMeta(currency);
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);

  if (['$', '€', '£', 'CA$', '₹', '₺'].includes(meta.symbol)) {
    return `${meta.symbol}${formatted}`;
  }
  return `${meta.symbol} ${formatted}`;
}

export function parseRamGb(ramSize) {
  if (!ramSize) return 0;
  const match = String(ramSize).match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
}

export function parseStorageGb(storageSize) {
  if (!storageSize) return 0;
  const str = String(storageSize).toUpperCase();
  const match = str.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  const val = Number(match[1]);
  return str.includes('TB') ? val * 1024 : val;
}

export function getStockMeta(statusId) {
  return (
    STOCK_STATUSES.find((s) => s.id === statusId) || {
      id: 'in_stock',
      label: 'In Stock',
    }
  );
}

export function formatSpecSummary(specs = {}) {
  const cpu = [specs.cpuFamily, specs.cpuModel].filter(Boolean).join(' ') || 'CPU —';
  const gpu =
    specs.gpu && specs.gpu !== 'Integrated'
      ? [specs.gpu, specs.gpuVram].filter(Boolean).join(' ')
      : specs.gpu || 'GPU —';
  const ram = [specs.ramSize, specs.ramType].filter(Boolean).join(' ') || 'RAM —';
  const storage = [specs.storageSize, specs.storageType].filter(Boolean).join(' ') || 'SSD —';
  const display =
    [specs.screenSize, specs.screenPanel, specs.screenRefresh].filter(Boolean).join(' ') ||
    'Display —';

  return { cpu, gpu, ram, storage, display };
}

export function formatBytes(bytes) {
  const val = Number(bytes || 0);
  if (val < 1024) return `${val} B`;
  if (val < 1024 * 1024) return `${(val / 1024).toFixed(1)} KB`;
  return `${(val / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatShortDate(timestamp) {
  if (!timestamp) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
