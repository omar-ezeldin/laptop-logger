# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React + Vanilla CSS, hosted on GitHub Pages via GitHub Actions

## Users

Retail laptop shoppers visiting physical computer malls, showrooms, and independent shops in person who need to log, photograph, compare, and follow up on candidate brand-new laptops on their phone.

## Product Purpose

SpecLog is a mobile-first, offline-capable shopping field logger where a shopper captures brand-new laptop candidates on the spot: selecting hardware specs via rapid tap-chips, attaching camera/gallery photos, recording multiple labeled phone numbers per laptop, organizing multiple laptops under each shop, comparing candidates side-by-side, and backing up everything as a portable JSON file.

## Positioning

Purpose-built for real in-store hardware shopping under bright retail lighting: works 100% offline in IndexedDB with zero login or backend required, links multiple laptops to each shop while keeping per-laptop salesman/WhatsApp phone numbers one tap away, and stores compressed photos directly alongside retail specs, stock status, warranty, and bundle extras.

## Operating Context

- Primary device: mobile phone (one-handed thumb operation while standing in a shop or comparing notes at home), with responsive tablet/desktop adaptation.
- Environment: static hosting on GitHub Pages (`https://omar-ezeldin.github.io/laptop-logger/`) with service worker offline caching.
- Data storage: IndexedDB (`shops`, `laptops`, `photos` blobs) plus `localStorage` for currency preferences, paired with single-file JSON Export/Import backup.

## Capabilities and Constraints

- Focuses on brand-new retail laptops: brand, model, SKU, price + currency, stock status (`In Stock`, `Last Unit`, `Order 2-3d`, `Out of Stock`), warranty, bundle extras (`Sealed Box`, `Free Bag`, `Free Mouse`, `0% Installment`, `Backlit KB`, `Arabic/EN KB`), CPU, GPU + VRAM, RAM, storage, display, and OS.
- Shops hold zero or more laptops; users can create shops inline inside the laptop logger or from the Shops tab, and add additional laptops directly from a shop's detail view.
- Each laptop holds zero or more labeled phone numbers (`tel:` call, `wa.me` WhatsApp inquiry, copy) with one-tap copy-from-shop chips.
- Photos are captured via device camera or gallery, resized/compressed client-side to JPEG (`max 1440px` full + `max 360px` thumbnail) and stored as IndexedDB `Blob`s.
- No server-side database or authentication; backup and cross-device transfer happen via JSON Export/Import.

## Product Principles

1. **Speed at the counter**: Logging a laptop and its specs takes taps, not typing paragraphs; custom values remain effortless when needed.
2. **Shop-aware, laptop-specific**: Shops group inventory and share quick-fill numbers, while every laptop keeps its own direct salesperson/WhatsApp contacts and photos.
3. **Offline-resilient by default**: All entries, thumbnails, and full photos live locally in IndexedDB and export cleanly to a single self-contained file.
4. **Readable at arm's length**: High-contrast daylight palette, monospace spec strips, and tabular pricing make side-by-side decisions unambiguous.

## Accessibility & Inclusion

- Minimum `44px` touch targets on primary actions, chips, and phone buttons.
- Minimum `16px` input font size to prevent mobile Safari focus zoom.
- Semantic HTML landmarks, ARIA labels on icon buttons, keyboard focus-visible rings, and `prefers-reduced-motion` support.
