import React from 'react';
import {
  ArrowLeftIcon,
  CopyIcon,
  EditIcon,
  LaptopIcon,
  PhoneIcon,
  PlusIcon,
  TrashIcon,
  WhatsAppIcon,
} from './Icons.jsx';
import { LaptopCard } from './LaptopCard.jsx';
import {
  buildWhatsAppUrl,
  getContactDisplayName,
  getContactSubtitle,
  sanitizeTelHref,
} from '../utils/phoneUtils.js';

export function ShopDetailView({
  shop,
  laptops,
  compareIds,
  onBack,
  onEditShop,
  onDeleteShop,
  onAddLaptopHere,
  onOpenLaptopDetail,
  onToggleShortlist,
  onToggleCompare,
  onOpenLightbox,
  onCopyText,
}) {
  if (!shop) {
    return (
      <div className="empty-state">
        <h2>Shop not found</h2>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          Back to Shops
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="shop-detail-heading">
      <div className="shop-detail-banner">
        <button type="button" className="back-link-btn" onClick={onBack}>
          <ArrowLeftIcon size={16} />
          <span>All Shops</span>
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 id="shop-detail-heading" className="view-title">
              {shop.name}
            </h1>
            {shop.location && <p className="view-subtitle">{shop.location}</p>}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEditShop(shop)}
            >
              <EditIcon size={14} />
              <span>Edit Shop</span>
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDeleteShop(shop, laptops.length)}
            >
              <TrashIcon size={14} />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {shop.phones?.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {shop.phones.map((phone) => {
              const displayName = getContactDisplayName(phone);
              const subtitle = getContactSubtitle(phone);
              const hasNumber = Boolean((phone.number || '').trim());
              return (
                <div key={phone.id || `${phone.salesmanName}-${phone.number}`} className="phone-contact-card">
                  <div className="phone-contact-meta">
                    <span className="phone-contact-label">
                      {displayName}
                      {subtitle ? ` · ${subtitle}` : ''}
                    </span>
                    {hasNumber && <span className="phone-contact-number">{phone.number}</span>}
                  </div>
                  {hasNumber && (
                    <div className="phone-contact-btns">
                      <a href={sanitizeTelHref(phone.number)} className="phone-action-link is-call">
                        <PhoneIcon size={14} />
                        <span>Call</span>
                      </a>
                      {phone.isWhatsApp && (
                        <a
                          href={buildWhatsAppUrl(phone.number)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="phone-action-link is-wa"
                        >
                          <WhatsAppIcon size={14} />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onCopyText(phone.number, 'Phone number copied')}
                        aria-label={`Copy ${phone.number}`}
                      >
                        <CopyIcon size={14} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {shop.notes && (
          <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-secondary)', whiteSpace: 'pre-wrap' }}>
            {shop.notes}
          </p>
        )}

        <div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onAddLaptopHere(shop.id)}
          >
            <PlusIcon size={18} />
            <span>Log Another Laptop at {shop.name}</span>
          </button>
        </div>
      </div>

      <div className="view-header">
        <div>
          <h2 className="view-title" style={{ fontSize: 18 }}>
            Laptops at this Shop ({laptops.length})
          </h2>
        </div>
      </div>

      {laptops.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <LaptopIcon size={26} />
          </div>
          <h2>No laptops logged at {shop.name} yet</h2>
          <p>Tap below to record the first laptop you inspect in this store.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onAddLaptopHere(shop.id)}
          >
            <PlusIcon size={17} />
            <span>Log Laptop at {shop.name}</span>
          </button>
        </div>
      ) : (
        <div className="laptops-grid">
          {laptops.map((laptop) => (
            <LaptopCard
              key={laptop.id}
              laptop={laptop}
              shop={shop}
              isCompared={compareIds.includes(laptop.id)}
              onOpenDetail={onOpenLaptopDetail}
              onOpenShop={() => {}}
              onToggleShortlist={onToggleShortlist}
              onToggleCompare={onToggleCompare}
              onOpenLightbox={onOpenLightbox}
            />
          ))}
        </div>
      )}
    </section>
  );
}
