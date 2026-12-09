import React, { useMemo } from 'react';
import { PhoneIcon, PlusIcon, ShopIcon, WhatsAppIcon } from './Icons.jsx';
import { formatPrice } from '../utils/formatters.js';
import { buildWhatsAppUrl, getContactDisplayName, sanitizeTelHref } from '../utils/phoneUtils.js';

export function ShopsView({
  shops,
  laptops,
  onOpenShopDetail,
  onOpenNewShop,
  onOpenNewLaptopForShop,
}) {
  const laptopsByShop = useMemo(() => {
    const map = new Map();
    for (const laptop of laptops) {
      if (!map.has(laptop.shopId)) map.set(laptop.shopId, []);
      map.get(laptop.shopId).push(laptop);
    }
    return map;
  }, [laptops]);

  return (
    <section aria-labelledby="shops-view-heading">
      <div className="view-header">
        <div>
          <h1 id="shops-view-heading" className="view-title">
            Shops
          </h1>
          <p className="view-subtitle">
            Group multiple laptops under each showroom or store and keep numbers handy.
          </p>
        </div>

        <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewShop}>
          <PlusIcon size={16} />
          <span>Add Shop</span>
        </button>
      </div>

      {shops.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <ShopIcon size={28} />
          </div>
          <h2>No shops added yet</h2>
          <p>
            Add a shop upfront or create one right inside the Log Laptop form when visiting a
            new store.
          </p>
          <button type="button" className="btn btn-primary" onClick={onOpenNewShop}>
            <PlusIcon size={18} />
            <span>Add First Shop</span>
          </button>
        </div>
      ) : (
        <div className="shops-grid">
          {shops.map((shop) => {
            const shopLaptops = laptopsByShop.get(shop.id) || [];
            const priced = shopLaptops.filter((l) => typeof l.price === 'number');
            const firstPhone = (shop.phones || []).find((p) => (p.number || '').trim()) || null;
            const waPhone =
              (shop.phones || []).find((p) => (p.number || '').trim() && p.isWhatsApp) || firstPhone;

            let priceRangeText = '';
            if (priced.length === 1) {
              priceRangeText = formatPrice(priced[0].price, priced[0].currency);
            } else if (priced.length > 1) {
              const sorted = [...priced].sort((a, b) => a.price - b.price);
              priceRangeText = `${formatPrice(sorted[0].price, sorted[0].currency)} – ${formatPrice(
                sorted[sorted.length - 1].price,
                sorted[sorted.length - 1].currency
              )}`;
            }

            return (
              <article key={shop.id} className="shop-card">
                <div className="shop-card-header">
                  <div>
                    <button
                      type="button"
                      className="shop-name-btn"
                      onClick={() => onOpenShopDetail(shop.id)}
                    >
                      {shop.name}
                    </button>
                    {shop.location && <div className="shop-location">{shop.location}</div>}
                  </div>

                  <span className="shop-count-badge">
                    {shopLaptops.length} {shopLaptops.length === 1 ? 'laptop' : 'laptops'}
                  </span>
                </div>

                {priceRangeText && (
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-secondary)' }} className="tabular">
                    Price range: {priceRangeText}
                  </div>
                )}

                {shopLaptops.length > 0 && (
                  <div className="shop-preview-list">
                    {shopLaptops.slice(0, 4).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        className="shop-preview-chip"
                        onClick={() => onOpenShopDetail(shop.id)}
                      >
                        {[l.brand, l.model].filter(Boolean).join(' ') || 'Untitled Laptop'}
                      </button>
                    ))}
                    {shopLaptops.length > 4 && (
                      <span className="shop-preview-chip">+{shopLaptops.length - 4} more</span>
                    )}
                  </div>
                )}

                <div className="shop-card-actions">
                  <div className="phone-actions-inline">
                    {firstPhone && (
                      <a href={sanitizeTelHref(firstPhone.number)} className="phone-action-link is-call">
                        <PhoneIcon size={14} />
                        <span>{getContactDisplayName(firstPhone)}</span>
                      </a>
                    )}
                    {waPhone && (
                      <a
                        href={buildWhatsAppUrl(waPhone.number)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="phone-action-link is-wa"
                      >
                        <WhatsAppIcon size={14} />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenNewLaptopForShop(shop.id)}
                    >
                      <PlusIcon size={14} />
                      <span>Add Laptop</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onOpenShopDetail(shop.id)}
                    >
                      Open
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
