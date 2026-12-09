export const BRANDS = [
  'Lenovo',
  'ASUS',
  'HP',
  'Dell',
  'Acer',
  'Apple',
  'MSI',
  'Gigabyte',
  'Huawei',
  'Samsung',
  'Razer',
  'LG',
];

export const CPU_FAMILIES = [
  'Core Ultra 9',
  'Core Ultra 7',
  'Core Ultra 5',
  'Core i9',
  'Core i7',
  'Core i5',
  'Ryzen AI 9',
  'Ryzen 9',
  'Ryzen 7',
  'Ryzen 5',
  'Apple M4',
  'Apple M3',
  'Snapdragon X',
];

export const GPUS = [
  'Integrated',
  'RTX 5070',
  'RTX 5060',
  'RTX 4070',
  'RTX 4060',
  'RTX 4050',
  'RTX 3050',
  'RX 7600S',
  'Intel Arc',
];

export const GPU_VRAMS = ['4GB', '6GB', '8GB', '12GB', '16GB'];

export const RAM_SIZES = ['8GB', '16GB', '24GB', '32GB', '64GB'];
export const RAM_CONFIGS = ['2 Slots', 'On-board', 'On-board + 1 Slot', '1 Slot'];
export const RAM_SPEEDS = [
  '3200 MHz',
  '4800 MHz',
  '5200 MHz',
  '5600 MHz',
  '6400 MHz',
  '7467 MHz',
  '7500 MHz',
  '8533 MHz',
];
export const RAM_TYPES = ['DDR5', 'LPDDR5X', 'DDR4', 'LPDDR5', 'Unified'];

export const STORAGE_SIZES = ['256GB', '512GB', '1TB', '2TB', '4TB'];
export const STORAGE_TYPES = ['NVMe Gen4', 'NVMe SSD', 'Dual Slot'];

export const SCREEN_SIZES = ['13.3"', '14"', '15.6"', '16"', '17.3"'];
export const SCREEN_PANELS = ['OLED', 'IPS', 'Mini-LED', 'Liquid Retina', 'TN'];
export const SCREEN_REFRESH = ['60Hz', '90Hz', '120Hz', '144Hz', '165Hz', '240Hz'];

export const OS_OPTIONS = ['Windows 11', 'DOS / No OS', 'macOS', 'Linux'];

export const STOCK_STATUSES = [
  { id: 'in_stock', label: 'In Stock' },
  { id: 'last_unit', label: 'Last Unit' },
  { id: 'order', label: 'Order 2–3d' },
  { id: 'out_of_stock', label: 'Out of Stock' },
];

export const WARRANTY_OPTIONS = [
  '1 Yr Local Agent',
  '2 Yr Official',
  'International',
  'Store 30 Days',
  'None',
];

export const BUNDLE_EXTRAS = [
  'Sealed Box',
  'Free Bag',
  'Free Mouse',
  '0% Installment',
  'Backlit KB',
  'Arabic/EN KB',
];

export const PHONE_LABELS = ['Salesman', 'WhatsApp', 'Shop Line', 'Manager', 'Branch'];

export const PHOTO_CAPTIONS = [
  'Front / Display',
  'Spec Sticker',
  'Price Tag',
  'Sealed Box',
  'Ports & Keyboard',
];

export const MODEL_SERIES_BY_BRAND = {
  Lenovo: ['Legion', 'LOQ', 'ThinkPad', 'IdeaPad', 'Yoga'],
  ASUS: ['ROG Strix', 'Zephyrus', 'TUF Gaming', 'Zenbook', 'Vivobook'],
  HP: ['Victus', 'Omen', 'Pavilion', 'Envy', 'ProBook'],
  Dell: ['XPS', 'Inspiron', 'Latitude', 'G15', 'Alienware'],
  Acer: ['Nitro', 'Predator', 'Swift', 'Aspire'],
  Apple: ['MacBook Air', 'MacBook Pro'],
  MSI: ['Katana', 'Cyborg', 'Stealth', 'Prestige', 'Thin'],
  Gigabyte: ['AORUS', 'Aero', 'G5'],
  Huawei: ['MateBook D', 'MateBook X', 'MateBook'],
  Samsung: ['Galaxy Book', 'Galaxy Book Pro', 'Galaxy Book Ultra'],
  Razer: ['Blade 14', 'Blade 15', 'Blade 16'],
  LG: ['gram', 'gram Pro'],
};

export const CURRENCIES = [
  { code: 'EGP', symbol: 'E£', label: 'EGP (E£)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'SAR', symbol: 'SAR', label: 'SAR' },
  { code: 'AED', symbol: 'AED', label: 'AED' },
  { code: 'CAD', symbol: 'CA$', label: 'CAD (CA$)' },
  { code: 'TRY', symbol: '₺', label: 'TRY (₺)' },
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
];

export function createEmptyLaptopDraft(shopId = '', defaultCurrency = 'EGP') {
  return {
    shopId,
    brand: '',
    model: '',
    sku: '',
    price: '',
    currency: defaultCurrency,
    stockStatus: '',
    warranty: '',
    extras: [],
    specs: {
      cpuFamily: '',
      cpuModel: '',
      gpu: '',
      gpuVram: '',
      ramSize: '',
      ramConfig: '',
      ramSpeed: '',
      ramType: '',
      storageSize: '',
      storageType: '',
      screenSize: '',
      screenPanel: '',
      screenRefresh: '',
      os: '',
    },
    phones: [],
    photoIds: [],
    shortlisted: false,
    notes: '',
  };
}
