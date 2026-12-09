import { CURRENCIES, STOCK_STATUSES } from './specPresets.js';

export function getCurrencyMeta(code) {
  return CURRENCIES.find((c) => c.code === code) || { code: code || 'USD', symbol: code || '$' };
}

export function formatPrice(price, currency = 'EGP') {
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
  if (!statusId) return null;
  return STOCK_STATUSES.find((s) => s.id === statusId) || null;
}

export function formatSpecSummary(specs = {}) {
  const cpu = [specs.cpuFamily, specs.cpuModel].filter(Boolean).join(' ');
  const gpu =
    specs.gpu && specs.gpu !== 'Integrated'
      ? [specs.gpu, specs.gpuVram].filter(Boolean).join(' ')
      : specs.gpu || '';
  const ramBase = [specs.ramSize, specs.ramType].filter(Boolean).join(' ');
  const ram = [ramBase, specs.ramSpeed, specs.ramConfig].filter(Boolean).join(' · ');
  const storage = [specs.storageSize, specs.storageType].filter(Boolean).join(' ');
  const display = [specs.screenSize, specs.screenPanel, specs.screenRefresh]
    .filter(Boolean)
    .join(' ');
  const os = specs.os || '';

  return {
    cpu,
    gpu,
    ram,
    ramConfig: specs.ramConfig || '',
    ramSpeed: specs.ramSpeed || '',
    storage,
    display,
    os,
  };
}

export function getPopulatedSpecCells(specs = {}) {
  const summary = formatSpecSummary(specs);
  return [
    { key: 'cpu', label: 'CPU', value: summary.cpu },
    { key: 'gpu', label: 'GPU', value: summary.gpu },
    { key: 'ram', label: 'RAM', value: summary.ram },
    { key: 'storage', label: 'Storage', value: summary.storage },
    { key: 'display', label: 'Display', value: summary.display },
    { key: 'os', label: 'OS', value: summary.os },
  ].filter((cell) => Boolean(cell.value));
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
