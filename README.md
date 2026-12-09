# SpecLog — Mobile-First Laptop Shopping Logger

A fast, offline-capable web application for logging, comparing, and following up on **brand-new laptops** while shopping across multiple retail stores.

**Live App (GitHub Pages):** https://omar-ezeldin.github.io/laptop-logger/

## Features

- **Guided One-At-A-Time Mobile Wizard**: Step smoothly through Shop, Brand, Model, Price (default **EGP**), CPU, GPU, RAM (capacity, slot config like `2 Slots` / `On-board` / `On-board + 1 Slot`, and speed in `MHz`), Storage, Display, Photos, Salesman, and Extras one focused option at a time with swipe navigation, preset tiles, auto-advance on Shop/Brand taps, and an Overview toggle when editing.
- **Unset-By-Default Fields**: Every spec and retail property starts blank—skip anything you don't know (`Don't know / Skip`) or clear it in one tap without polluting your cards with guessed defaults.
- **Multiple Laptops & Salespeople per Shop**: Group candidates by shop, use **Save & Log Another** or **Log with [Salesman]** when one salesman shows multiple laptops, or add different salespeople in the same shop and filter the shop's inventory by salesman.
- **Salesman Names & Per-Laptop Phones**: Store salesman names alongside labeled phone numbers (Salesman, WhatsApp, Shop Desk) on each laptop with one-tap **Call** (`tel:`), personalized **WhatsApp** (`wa.me`), and **Copy**, plus quick-fill chips from the shop's salespeople.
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
