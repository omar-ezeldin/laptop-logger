export function sanitizeTelHref(phone) {
  if (!phone) return '';
  const trimmed = String(phone).trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return `tel:${hasPlus ? '+' : ''}${digits}`;
}

export function buildWhatsAppUrl(phone, message = '') {
  if (!phone) return '';
  let digits = String(phone).trim().replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function formatPhoneDisplay(phone) {
  if (!phone) return '';
  return String(phone).replace(/\s+/g, ' ').trim();
}

export function getContactDisplayName(phone) {
  if (!phone) return '';
  return (
    (phone.salesmanName || '').trim() ||
    (phone.label || '').trim() ||
    formatPhoneDisplay(phone.number)
  );
}

export function getContactSubtitle(phone) {
  if (!phone) return '';
  const salesman = (phone.salesmanName || '').trim();
  const label = (phone.label || '').trim();
  if (salesman && label && salesman.toLowerCase() !== label.toLowerCase()) {
    return label;
  }
  return '';
}

export function buildLaptopInquiryMessage(laptop, shopName = '', contact = null) {
  const title = [laptop?.brand, laptop?.model].filter(Boolean).join(' ') || 'this laptop';
  const cpu = [laptop?.specs?.cpuFamily, laptop?.specs?.cpuModel].filter(Boolean).join(' ');
  const ram = laptop?.specs?.ramSize || '';
  const specChunk = [cpu, ram].filter(Boolean).join(', ');
  const shopChunk = shopName ? ` at ${shopName}` : '';
  const salesmanName = (contact?.salesmanName || '').trim();
  const greeting = salesmanName ? `Hi ${salesmanName},` : 'Hi,';
  return `${greeting} I am inquiring about the ${title}${specChunk ? ` (${specChunk})` : ''}${shopChunk}. Is it currently available?`;
}

export function normalizePhoneKey(phone) {
  return String(phone || '').replace(/\D/g, '');
}

export function getContactMatchKey(phone) {
  if (!phone) return '';
  const digits = normalizePhoneKey(phone.number);
  if (digits) return `num:${digits}`;
  const name = (phone.salesmanName || '').trim().toLowerCase();
  if (name) return `name:${name}`;
  const label = (phone.label || '').trim().toLowerCase();
  return label ? `lbl:${label}` : '';
}

export function getShopSalespeople(shop, shopLaptops = []) {
  const byKey = new Map();

  const upsertContact = (raw, laptopId = null) => {
    const key = getContactMatchKey(raw);
    if (!key) return;

    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        key,
        id: raw.id || key,
        salesmanName: (raw.salesmanName || '').trim(),
        number: (raw.number || '').trim(),
        label: (raw.label || '').trim() || 'Salesman',
        isWhatsApp: Boolean(raw.isWhatsApp),
        laptopIds: laptopId ? new Set([laptopId]) : new Set(),
      });
      return;
    }

    if (!existing.salesmanName && (raw.salesmanName || '').trim()) {
      existing.salesmanName = raw.salesmanName.trim();
    }
    if (!existing.number && (raw.number || '').trim()) {
      existing.number = raw.number.trim();
    }
    if (existing.label === 'Shop Contact' && (raw.label || '').trim()) {
      existing.label = raw.label.trim();
    }
    existing.isWhatsApp = existing.isWhatsApp || Boolean(raw.isWhatsApp);
    if (laptopId) {
      existing.laptopIds.add(laptopId);
    }
  };

  for (const phone of shop?.phones || []) {
    upsertContact(phone, null);
  }

  for (const laptop of shopLaptops || []) {
    for (const phone of laptop?.phones || []) {
      upsertContact(phone, laptop.id);
    }
  }

  return Array.from(byKey.values())
    .map((entry) => ({
      key: entry.key,
      id: entry.id,
      salesmanName: entry.salesmanName,
      number: entry.number,
      label: entry.label,
      isWhatsApp: entry.isWhatsApp,
      laptopCount: entry.laptopIds.size,
    }))
    .sort((a, b) => {
      if (b.laptopCount !== a.laptopCount) return b.laptopCount - a.laptopCount;
      return getContactDisplayName(a).localeCompare(getContactDisplayName(b));
    });
}
