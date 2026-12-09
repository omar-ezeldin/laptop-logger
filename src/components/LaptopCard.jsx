import React from 'react';
import {
  CompareIcon,
  LaptopIcon,
  PhoneIcon,
  ShopIcon,
  StarIcon,
  WhatsAppIcon,
} from './Icons.jsx';
import { usePhotoUrl } from '../hooks/usePhotoUrl.js';
import { formatPrice, formatSpecSummary, getStockMeta } from '../utils/formatters.js';
import {
  buildLaptopInquiryMessage,
  buildWhatsAppUrl,
  sanitizeTelHref,
} from '../utils/phoneUtils.js';

export function LaptopCard({
  laptop,
  shop,
  isCompared,
  onOpenDetail,
  onOpenShop,
  onToggleShortlist,
  onToggleCompare,
  onOpenLightbox,
}) {
  const coverId = laptop.photoIds?.[0] || '';
  const { url: coverUrl } = usePhotoUrl(coverId, true);
  const stock = getStockMeta(laptop.stockStatus);
  const specSummary = formatSpecSummary(laptop.specs);
  const phones = laptop.phones || [];
  const primaryPhone = phones[0] || null;
  const whatsappPhone = phones.find((p) => p.isWhatsApp) || primaryPhone;
  const inquiryMessage = buildLaptopInquiryMessage(laptop, shop?.name || '');

  return (
    <article className="laptop-card" data-laptop-id={laptop.id}>
      <div className="laptop-card-top">
        <button
          type="button"
          className="laptop-thumb-btn"
          onClick={() => {
            if (laptop.photoIds?.length) {
              onOpenLightbox(laptop.photoIds, 0);
            } else {
              onOpenDetail(laptop);
            }
          }}
          aria-label={
            laptop.photoIds?.length
              ? `View photos of ${laptop.brand} ${laptop.model}`
              : `Open details for ${laptop.brand} ${laptop.model}`
          }
        >
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${laptop.brand} ${laptop.model}`}
              className="laptop-thumb-img"
            />
          ) : (
            <LaptopIcon size={28} />
          )}
          {laptop.photoIds?.length > 1 && (
            <span className="photo-count-badge">+{laptop.photoIds.length - 1}</span>
          )}
        </button>

        <div className="laptop-card-head">
          <div className="laptop-title-row">
            <button
              type="button"
              className="laptop-title-btn"
              onClick={() => onOpenDetail(laptop)}
            >
              <span className="laptop-brand">{laptop.brand || 'Laptop'}</span>
              <span className="laptop-model">{laptop.model || 'Untitled Model'}</span>
            </button>

            <button
              type="button"
              className={`icon-btn ${laptop.shortlisted ? 'is-starred' : ''}`}
              aria-label={laptop.shortlisted ? 'Remove from shortlist' : 'Add to shortlist'}
              aria-pressed={Boolean(laptop.shortlisted)}
              onClick={() => onToggleShortlist(laptop)}
            >
              <StarIcon size={18} filled={Boolean(laptop.shortlisted)} />
            </button>
          </div>

          <div className="laptop-shop-row">
            {shop && (
              <button
                type="button"
                className="shop-tag-btn"
                onClick={() => onOpenShop(shop.id)}
              >
                <ShopIcon size={13} />
                <span>{shop.name}</span>
              </button>
            )}
            <span className={`stock-badge stock-${stock.id}`}>{stock.label}</span>
          </div>

          <div className="laptop-price-row">
            <span className="laptop-price">{formatPrice(laptop.price, laptop.currency)}</span>
            {laptop.warranty && <span className="laptop-warranty">{laptop.warranty}</span>}
          </div>
        </div>
      </div>

      <div className="spec-strip" onClick={() => onOpenDetail(laptop)} role="button" tabIndex={0} onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail(laptop);
        }
      }}>
        <div className="spec-cell">
          <span className="spec-cell-label">CPU</span>
          <span className="spec-cell-val">{specSummary.cpu}</span>
        </div>
        <div className="spec-cell">
          <span className="spec-cell-label">GPU</span>
          <span className="spec-cell-val">{specSummary.gpu}</span>
        </div>
        <div className="spec-cell">
          <span className="spec-cell-label">RAM</span>
          <span className="spec-cell-val">{specSummary.ram}</span>
        </div>
        <div className="spec-cell">
          <span className="spec-cell-label">Storage</span>
          <span className="spec-cell-val">{specSummary.storage}</span>
        </div>
        <div className="spec-cell spec-cell-wide">
          <span className="spec-cell-label">Display</span>
          <span className="spec-cell-val">{specSummary.display}</span>
        </div>
      </div>

      {laptop.extras?.length > 0 && (
        <div className="extras-row">
          {laptop.extras.slice(0, 4).map((extra) => (
            <span key={extra} className="extra-pill">
              {extra}
            </span>
          ))}
        </div>
      )}

      <div className="laptop-card-footer">
        <div className="phone-actions-inline">
          {primaryPhone ? (
            <>
              <a
                href={sanitizeTelHref(primaryPhone.number)}
                className="phone-action-link is-call"
                aria-label={`Call ${primaryPhone.label || 'contact'} ${primaryPhone.number}`}
              >
                <PhoneIcon size={14} />
                <span>{primaryPhone.label || primaryPhone.number}</span>
              </a>
              {whatsappPhone && (
                <a
                  href={buildWhatsAppUrl(whatsappPhone.number, inquiryMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="phone-action-link is-wa"
                  aria-label={`WhatsApp ${whatsappPhone.number}`}
                >
                  <WhatsAppIcon size={14} />
                  <span>WhatsApp</span>
                </a>
              )}
              {phones.length > 1 && (
                <button
                  type="button"
                  className="phone-more-tag"
                  onClick={() => onOpenDetail(laptop)}
                >
                  +{phones.length - 1} more
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              className="phone-more-tag"
              onClick={() => onOpenDetail(laptop)}
            >
              No phone logged
            </button>
          )}
        </div>

        <div className="card-action-cluster">
          <button
            type="button"
            className={`compare-toggle-btn ${isCompared ? 'is-active' : ''}`}
            aria-pressed={isCompared}
            onClick={() => onToggleCompare(laptop.id)}
          >
            <CompareIcon size={14} />
            <span>{isCompared ? 'Comparing' : 'Compare'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
