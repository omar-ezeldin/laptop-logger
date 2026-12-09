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

export function buildLaptopInquiryMessage(laptop, shopName = '') {
  const title = [laptop?.brand, laptop?.model].filter(Boolean).join(' ') || 'this laptop';
  const cpu = [laptop?.specs?.cpuFamily, laptop?.specs?.cpuModel].filter(Boolean).join(' ');
  const ram = laptop?.specs?.ramSize || '';
  const specChunk = [cpu, ram].filter(Boolean).join(', ');
  const shopChunk = shopName ? ` at ${shopName}` : '';
  return `Hi, I am inquiring about the ${title}${specChunk ? ` (${specChunk})` : ''}${shopChunk}. Is it currently available?`;
}

export function normalizePhoneKey(phone) {
  return String(phone || '').replace(/\D/g, '');
}
