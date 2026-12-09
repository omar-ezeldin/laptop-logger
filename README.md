# SpecLog — Mobile-First Laptop Shopping Logger

A fast, offline-capable web application for logging, comparing, and following up on **brand-new laptops** while shopping across multiple retail stores.

**Live App (GitHub Pages):** https://omar-ezeldin.github.io/laptop-logger/

## Features

- **Rapid Spec Picker**: Tap-friendly chips for Brand, CPU family & exact chip, GPU & VRAM, RAM size/type, SSD storage, Display size/panel/refresh rate, OS, Stock status, Warranty, and Bundle extras — with seamless custom inputs.
- **Multiple Laptops per Shop**: Organize candidates by shop, add shops upfront or inline while logging a laptop, view a shop's full inventory, and tap **+ Log Another Laptop** directly from any shop.
- **Per-Laptop Phone Numbers**: Store multiple labeled contacts (Salesman, WhatsApp, Shop Line) on each laptop with one-tap **Call** (`tel:`), prefilled **WhatsApp** (`wa.me`), and **Copy**, plus quick-fill chips from the shop's numbers.
- **Camera & Gallery Photos**: Take photos directly from your phone camera or pick from your gallery; images are automatically resized and compressed client-side to JPEG (`1440px` full + `360px` thumbnail) and stored in IndexedDB with captions and a fullscreen lightbox.
- **Side-by-Side Comparison**: Compare up to 4 laptops in a sticky-column table with lowest-price highlighting.
- **100% Offline & Portable Backup**: Powered by IndexedDB + PWA service worker, with one-click JSON export and import (including full-resolution photos) to back up or transfer between devices.

## Mobile Installation (PWA)

1. Open `https://omar-ezeldin.github.io/laptop-logger/` in Safari (iOS) or Chrome (Android).
2. Tap **Share → Add to Home Screen** (iOS) or **Install app / Add to Home screen** (Android).
3. Launch like a native app — works even inside malls with weak signal.

## Local Development

```bash
npm install
npm run dev
```

### Tests & Production Build

```bash
npm test
npm run build
```
