import { saveLaptop, savePhoto, saveShop } from './storage.js';
import { generateId } from '../utils/formatters.js';

function createShowroomDemoPhotoBlobs({ title, subtitle, specLine, accentColor, priceText }) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      const fallback = new Blob(['demo-photo'], { type: 'image/jpeg' });
      resolve({ blob: fallback, thumbBlob: fallback, width: 960, height: 640 });
      return;
    }

    const drawCard = (width, height) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const scale = width / 960;

      // Showroom desk gradient backdrop
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#131C1F');
      grad.addColorStop(1, '#203036');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural grid accent
      ctx.fillStyle = accentColor;
      ctx.fillRect(0, 0, width, 10 * scale);

      // Stylized laptop chassis silhouette
      const chassisX = 160 * scale;
      const chassisY = 85 * scale;
      const chassisW = 640 * scale;
      const chassisH = 365 * scale;

      ctx.fillStyle = '#0D1316';
      ctx.strokeStyle = '#384B52';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.roundRect(chassisX, chassisY, chassisW, chassisH, 16 * scale);
      ctx.fill();
      ctx.stroke();

      // Laptop screen interior
      ctx.fillStyle = '#19292E';
      ctx.fillRect(chassisX + 20 * scale, chassisY + 20 * scale, chassisW - 40 * scale, chassisH - 52 * scale);

      // Screen content: spec card inside display
      ctx.fillStyle = accentColor;
      ctx.fillRect(chassisX + 46 * scale, chassisY + 52 * scale, 110 * scale, 8 * scale);

      ctx.fillStyle = '#F4F7F6';
      ctx.font = `700 ${Math.round(38 * scale)}px sans-serif`;
      ctx.fillText(title, chassisX + 46 * scale, chassisY + 114 * scale);

      ctx.fillStyle = '#9CB0B6';
      ctx.font = `500 ${Math.round(24 * scale)}px sans-serif`;
      ctx.fillText(subtitle, chassisX + 46 * scale, chassisY + 156 * scale);

      // Monospace spec pill on screen
      ctx.fillStyle = '#111A1D';
      ctx.fillRect(chassisX + 46 * scale, chassisY + 195 * scale, chassisW - 92 * scale, 56 * scale);
      ctx.fillStyle = '#6CE0D8';
      ctx.font = `600 ${Math.round(21 * scale)}px monospace`;
      ctx.fillText(specLine, chassisX + 66 * scale, chassisY + 231 * scale);

      // Showroom price sticker badge
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(chassisX + 46 * scale, chassisY + 272 * scale, 220 * scale, 54 * scale, 10 * scale);
      ctx.fill();
      ctx.fillStyle = '#131C1F';
      ctx.font = `800 ${Math.round(26 * scale)}px sans-serif`;
      ctx.fillText(priceText, chassisX + 68 * scale, chassisY + 308 * scale);

      // Base keyboard lip
      ctx.fillStyle = '#4A595E';
      ctx.beginPath();
      ctx.roundRect(105 * scale, chassisY + chassisH + 4 * scale, 750 * scale, 22 * scale, 8 * scale);
      ctx.fill();

      // Caption footer
      ctx.fillStyle = '#9CB0B6';
      ctx.font = `500 ${Math.round(20 * scale)}px sans-serif`;
      ctx.fillText('SAMPLE SHOWROOM SNAPSHOT', 48 * scale, height - 34 * scale);

      return canvas;
    };

    const fullCanvas = drawCard(960, 640);
    const thumbCanvas = drawCard(360, 240);

    if (!fullCanvas || !thumbCanvas) {
      const fallback = new Blob(['demo-photo'], { type: 'image/jpeg' });
      resolve({ blob: fallback, thumbBlob: fallback, width: 960, height: 640 });
      return;
    }

    fullCanvas.toBlob(
      (blob) => {
        thumbCanvas.toBlob(
          (thumbBlob) => {
            resolve({
              blob: blob || new Blob(['demo-photo'], { type: 'image/jpeg' }),
              thumbBlob: thumbBlob || blob || new Blob(['demo-photo'], { type: 'image/jpeg' }),
              width: 960,
              height: 640,
            });
          },
          'image/jpeg',
          0.78
        );
      },
      'image/jpeg',
      0.85
    );
  });
}

export async function seedDemoTrip() {
  const now = Date.now();
  const shop1Id = generateId();
  const shop2Id = generateId();

  const shop1 = {
    id: shop1Id,
    name: 'Apex Tech Hub',
    location: 'El Bostan Mall, Floor 2, Unit B14',
    phones: [
      { id: generateId(), salesmanName: 'Reception', number: '+201001482000', label: 'Shop Desk', isWhatsApp: false },
      { id: generateId(), salesmanName: 'Mona', number: '+201001482001', label: 'Store WhatsApp', isWhatsApp: true },
    ],
    notes: 'Authorized Lenovo & ASUS partner. Accepts zero-fee 6-month installment.',
    createdAt: now - 3600_000 * 4,
    updatedAt: now - 3600_000 * 2,
  };

  const shop2 = {
    id: shop2Id,
    name: 'Metro Digital Store',
    location: 'Downtown Tech Arcade, Suite 108',
    phones: [
      { id: generateId(), salesmanName: 'Hossam', number: '+201111933100', label: 'Main Line', isWhatsApp: true },
    ],
    notes: 'Good pricing on HP Victus and MacBook Air sealed units.',
    createdAt: now - 3600_000 * 3,
    updatedAt: now - 3600_000 * 1,
  };

  await Promise.all([saveShop(shop1), saveShop(shop2)]);

  const demoSpecs = [
    {
      shopId: shop1Id,
      brand: 'Lenovo',
      model: 'Legion Slim 5 16',
      sku: '83DH003NUS',
      price: 58500,
      currency: 'EGP',
      stockStatus: 'in_stock',
      warranty: '2 Yr Official',
      extras: ['Sealed Box', 'Free Bag', 'Backlit KB'],
      specs: {
        cpuFamily: 'Ryzen 7',
        cpuModel: '8845HS',
        gpu: 'RTX 4060',
        gpuVram: '8GB',
        ramSize: '16GB',
        ramConfig: '2 Slots',
        ramSpeed: '5600 MHz',
        ramType: 'DDR5',
        storageSize: '1TB',
        storageType: 'NVMe Gen4',
        screenSize: '16"',
        screenPanel: 'IPS',
        screenRefresh: '165Hz',
        os: 'Windows 11',
      },
      phones: [
        { id: generateId(), salesmanName: 'Karim', number: '+201001482555', label: 'Salesman', isWhatsApp: true },
        { id: generateId(), salesmanName: 'Reception', number: '+201001482000', label: 'Shop Desk', isWhatsApp: false },
      ],
      shortlisted: true,
      notes: 'Clean cooling vents, 100% sRGB 1600p panel. Salesman promised free wireless mouse if bought this week.',
      accentColor: '#0D6E6E',
      offsetMs: 3000_000,
    },
    {
      shopId: shop1Id,
      brand: 'ASUS',
      model: 'Zenbook 14 OLED',
      sku: 'UX3405MA',
      price: 47900,
      currency: 'EGP',
      stockStatus: 'last_unit',
      warranty: '1 Yr Local Agent',
      extras: ['Sealed Box', 'Free Sleeve', 'Backlit KB'],
      specs: {
        cpuFamily: 'Core Ultra 7',
        cpuModel: '155H',
        gpu: 'Intel Arc',
        gpuVram: '',
        ramSize: '16GB',
        ramConfig: 'On-board',
        ramSpeed: '7467 MHz',
        ramType: 'LPDDR5X',
        storageSize: '1TB',
        storageType: 'NVMe Gen4',
        screenSize: '14"',
        screenPanel: 'OLED',
        screenRefresh: '120Hz',
        os: 'Windows 11',
      },
      phones: [
        { id: generateId(), salesmanName: 'Mona', number: '+201001482001', label: 'Store WhatsApp', isWhatsApp: true },
      ],
      shortlisted: true,
      notes: 'Ultra light 1.2kg aluminum build, vibrant 2.8K OLED panel. Last sealed box in stock.',
      accentColor: '#1E6F5C',
      offsetMs: 2400_000,
    },
    {
      shopId: shop2Id,
      brand: 'HP',
      model: 'Victus 16 Gaming',
      sku: '16-r1045nr',
      price: 52000,
      currency: 'EGP',
      stockStatus: 'in_stock',
      warranty: '1 Yr Local Agent',
      extras: ['Sealed Box', '0% Installment', 'Free Bag'],
      specs: {
        cpuFamily: 'Core i7',
        cpuModel: '14650HX',
        gpu: 'RTX 4060',
        gpuVram: '8GB',
        ramSize: '32GB',
        ramConfig: '2 Slots',
        ramSpeed: '5600 MHz',
        ramType: 'DDR5',
        storageSize: '1TB',
        storageType: 'NVMe Gen4',
        screenSize: '16"',
        screenPanel: 'IPS',
        screenRefresh: '144Hz',
        os: 'DOS / No OS',
      },
      phones: [
        { id: generateId(), salesmanName: 'Tarek', number: '+201111933999', label: 'Gaming Dept', isWhatsApp: true },
        { id: generateId(), salesmanName: 'Hossam', number: '+201111933100', label: 'Main Line', isWhatsApp: true },
      ],
      shortlisted: false,
      notes: 'Already upgraded to 32GB DDR5 by distributor. Ships without Windows preinstalled.',
      accentColor: '#C26D00',
      offsetMs: 1800_000,
    },
    {
      shopId: shop2Id,
      brand: 'Apple',
      model: 'MacBook Air 15',
      sku: 'MXD13LL/A',
      price: 64500,
      currency: 'EGP',
      stockStatus: 'order',
      warranty: 'International',
      extras: ['Sealed Box', 'Arabic/EN KB'],
      specs: {
        cpuFamily: 'Apple M3',
        cpuModel: '8-Core',
        gpu: 'Integrated',
        gpuVram: '',
        ramSize: '16GB',
        ramConfig: 'On-board',
        ramSpeed: '6400 MHz',
        ramType: 'Unified',
        storageSize: '512GB',
        storageType: 'NVMe SSD',
        screenSize: '15.6"',
        screenPanel: 'Liquid Retina',
        screenRefresh: '60Hz',
        os: 'macOS',
      },
      phones: [
        { id: generateId(), salesmanName: 'Hossam', number: '+201111933100', label: 'Main Line', isWhatsApp: true },
      ],
      shortlisted: false,
      notes: '16GB Midnight color arrives in 48 hours from distributor warehouse; E£ 5,000 deposit to reserve.',
      accentColor: '#2D4F6C',
      offsetMs: 900_000,
    },
  ];

  for (const item of demoSpecs) {
    const laptopId = generateId();
    const photoId = generateId();
    const specLine = `${item.specs.cpuFamily} · ${item.specs.gpu} · ${item.specs.ramSize} · ${item.specs.storageSize}`;
    const priceText = `E£ ${item.price.toLocaleString('en-US')}`;
    const { blob, thumbBlob, width, height } = await createShowroomDemoPhotoBlobs({
      title: `${item.brand} ${item.model}`,
      subtitle: item.sku,
      specLine,
      accentColor: item.accentColor,
      priceText,
    });

    await savePhoto({
      id: photoId,
      laptopId,
      blob,
      thumbBlob,
      mimeType: 'image/jpeg',
      caption: 'Showroom Spec Card',
      width,
      height,
      size: blob.size,
      createdAt: now - item.offsetMs,
    });

    const { accentColor, offsetMs, ...laptopPayload } = item;
    await saveLaptop({
      ...laptopPayload,
      id: laptopId,
      photoIds: [photoId],
      createdAt: now - offsetMs,
      updatedAt: now - offsetMs,
    });
  }
}
