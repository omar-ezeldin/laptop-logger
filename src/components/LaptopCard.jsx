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
import { formatPrice, getPopulatedSpecCells, getStockMeta } from '../utils/formatters.js';
import {
  buildLaptopInquiryMessage,
  buildWhatsAppUrl,
  getContactDisplayName,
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
  const specCells = getPopulatedSpecCells(laptop.specs);
  const phones = laptop.phones || [];
  const primaryCallable = phones.find((p) => (p.number || '').trim()) || null;
  const primaryContact = primaryCallable || phones[0] || null;
  const whatsappPhone = phones.find((p) => (p.number || '').trim() && p.isWhatsApp) || primaryCallable;
  const inquiryMessage = buildLaptopInquiryMessage(laptop, shop?.name || '', whatsappPhone);

  const displayBrand = laptop.brand || '';
  const displayModel = laptop.model || (displayBrand ? '' : 'Untitled Laptop');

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
              ? `View photos of ${laptop.brand || ''} ${laptop.model || 'laptop'}`
              : `Open details for ${laptop.brand || ''} ${laptop.model || 'laptop'}`
          }
        >
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${laptop.brand || ''} ${laptop.model || 'Laptop'}`.trim()}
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
              {displayBrand && <span className="laptop-brand">{displayBrand}</span>}
              {displayModel && <span className="laptop-model">{displayModel}</span>}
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

          {(shop || stock) && (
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
              {stock && <span className={`stock-badge stock-${stock.id}`}>{stock.label}</span>}
            </div>
          )}

          <div className="laptop-price-row">
            <span className="laptop-price">{formatPrice(laptop.price, laptop.currency)}</span>
            {laptop.warranty && <span className="laptop-warranty">{laptop.warranty}</span>}
          </div>
        </div>
      </div>

      {specCells.length > 0 ? (
        <div
          className="spec-strip"
          onClick={() => onOpenDetail(laptop)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenDetail(laptop);
            }
          }}
        >
          {specCells.map((cell, index) => {
            const isOddLast =
              specCells.length === 1 ||
              (specCells.length % 2 === 1 && index === specCells.length - 1);
            return (
              <div
                key={cell.key}
                className={`spec-cell ${isOddLast ? 'spec-cell-wide' : ''}`}
              >
                <span className="spec-cell-label">{cell.label}</span>
                <span className="spec-cell-val">{cell.value}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <button
          type="button"
          className="spec-strip-empty"
          onClick={() => onOpenDetail(laptop)}
        >
          Specs not set yet — tap to view or add
        </button>
      )}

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
          {primaryCallable ? (
            <>
              <a
                href={sanitizeTelHref(primaryCallable.number)}
                className="phone-action-link is-call"
                aria-label={`Call ${getContactDisplayName(primaryCallable)} ${primaryCallable.number}`}
              >
                <PhoneIcon size={14} />
                <span>{getContactDisplayName(primaryCallable)}</span>
              </a>
              {whatsappPhone && (
                <a
                  href={buildWhatsAppUrl(whatsappPhone.number, inquiryMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="phone-action-link is-wa"
                  aria-label={`WhatsApp ${getContactDisplayName(whatsappPhone)}`}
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
          ) : primaryContact ? (
            <button
              type="button"
              className="phone-more-tag"
              onClick={() => onOpenDetail(laptop)}
            >
              Salesman: {getContactDisplayName(primaryContact)}
            </button>
          ) : (
            <button
              type="button"
              className="phone-more-tag"
              onClick={() => onOpenDetail(laptop)}
            >
              No contact logged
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
