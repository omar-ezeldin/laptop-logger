import React from 'react';
import {
  CloneIcon,
  CloseIcon,
  CompareIcon,
  CopyIcon,
  EditIcon,
  PhoneIcon,
  ShopIcon,
  StarIcon,
  TrashIcon,
  WhatsAppIcon,
} from './Icons.jsx';
import { usePhotoUrl } from '../hooks/usePhotoUrl.js';
import { formatPrice, formatShortDate, getStockMeta } from '../utils/formatters.js';
import {
  buildLaptopInquiryMessage,
  buildWhatsAppUrl,
  getContactDisplayName,
  getContactSubtitle,
  sanitizeTelHref,
} from '../utils/phoneUtils.js';

function DetailPhotoSlide({ photoId, index, onOpen }) {
  const { url, photoMeta } = usePhotoUrl(photoId, false);
  return (
    <button
      type="button"
      className="detail-photo-item"
      onClick={() => onOpen(index)}
      aria-label={`Open full photo ${index + 1}`}
    >
      {url ? (
        <img src={url} alt={photoMeta?.caption || `Laptop photo ${index + 1}`} />
      ) : (
        <div style={{ aspectRatio: '4 / 3', display: 'grid', placeItems: 'center' }}>
          Loading...
        </div>
      )}
      <div className="detail-photo-caption">
        {photoMeta?.caption || `Photo ${index + 1}`}
      </div>
    </button>
  );
}

export function LaptopDetailModal({
  laptop,
  shop,
  isCompared,
  onClose,
  onEdit,
  onDuplicate,
  onLogAnotherSameSalesman,
  onDelete,
  onToggleShortlist,
  onToggleCompare,
  onOpenShop,
  onOpenLightbox,
  onCopyText,
}) {
  if (!laptop) return null;

  const stock = getStockMeta(laptop.stockStatus);
  const specs = laptop.specs || {};

  const specRows = [
    ['CPU', [specs.cpuFamily, specs.cpuModel].filter(Boolean).join(' ')],
    ['Graphics', [specs.gpu, specs.gpuVram].filter(Boolean).join(' ')],
    ['RAM', [specs.ramSize, specs.ramType].filter(Boolean).join(' ')],
    ['RAM Config', specs.ramConfig],
    ['RAM Speed', specs.ramSpeed],
    ['Storage', [specs.storageSize, specs.storageType].filter(Boolean).join(' ')],
    ['Display', [specs.screenSize, specs.screenPanel, specs.screenRefresh].filter(Boolean).join(' ')],
    ['OS', specs.os],
    ['SKU / Model #', laptop.sku],
    ['Warranty', laptop.warranty],
  ].filter(([, val]) => Boolean(val));

  const canLogSameSalesman = Boolean(laptop.shopId || (laptop.phones && laptop.phones.length > 0));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-laptop-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close details">
            <CloseIcon size={20} />
          </button>
          <h2 id="detail-laptop-title" className="modal-title">
            {[laptop.brand, laptop.model].filter(Boolean).join(' ') || 'Untitled Laptop'}
          </h2>
          <button
            type="button"
            className={`icon-btn ${laptop.shortlisted ? 'is-starred' : ''}`}
            aria-label={laptop.shortlisted ? 'Remove from shortlist' : 'Add to shortlist'}
            onClick={() => onToggleShortlist(laptop)}
          >
            <StarIcon size={19} filled={Boolean(laptop.shortlisted)} />
          </button>
        </div>

        <div className="modal-body">
          {laptop.photoIds?.length > 0 && (
            <div className="detail-gallery">
              {laptop.photoIds.map((pid, idx) => (
                <DetailPhotoSlide
                  key={pid}
                  photoId={pid}
                  index={idx}
                  onOpen={(i) => onOpenLightbox(laptop.photoIds, i)}
                />
              ))}
            </div>
          )}

          <div className="form-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span className="laptop-price" style={{ fontSize: 26 }}>
                {formatPrice(laptop.price, laptop.currency)}
              </span>
              {stock && <span className={`stock-badge stock-${stock.id}`}>{stock.label}</span>}
            </div>

            {shop && (
              <button
                type="button"
                className="shop-tag-btn"
                style={{ alignSelf: 'flex-start', padding: '6px 10px', fontSize: 13 }}
                onClick={() => {
                  onClose();
                  onOpenShop(shop.id);
                }}
              >
                <ShopIcon size={15} />
                <span>
                  {shop.name}
                  {shop.location ? ` · ${shop.location}` : ''}
                </span>
              </button>
            )}

            {laptop.extras?.length > 0 && (
              <div className="extras-row">
                {laptop.extras.map((extra) => (
                  <span key={extra} className="extra-pill">
                    {extra}
                  </span>
                ))}
              </div>
            )}

            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              Logged {formatShortDate(laptop.createdAt)}
            </span>
          </div>

          <div className="form-section">
            <h3 className="form-section-title">Hardware Specifications</h3>
            {specRows.length > 0 ? (
              <table className="detail-spec-table">
                <tbody>
                  {specRows.map(([label, value]) => (
                    <tr key={label}>
                      <th>{label}</th>
                      <td>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
                No specs filled out yet. Tap Edit to add any spec.
              </p>
            )}
          </div>

          <div className="form-section">
            <h3 className="form-section-title">
              Salesman &amp; Phone Numbers ({laptop.phones?.length || 0})
            </h3>
            {laptop.phones?.length > 0 ? (
              laptop.phones.map((phone) => {
                const displayName = getContactDisplayName(phone);
                const subtitle = getContactSubtitle(phone);
                const hasNumber = Boolean((phone.number || '').trim());
                const inquiry = buildLaptopInquiryMessage(laptop, shop?.name || '', phone);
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
                        <a
                          href={sanitizeTelHref(phone.number)}
                          className="phone-action-link is-call"
                        >
                          <PhoneIcon size={14} />
                          <span>Call</span>
                        </a>
                        {phone.isWhatsApp && (
                          <a
                            href={buildWhatsAppUrl(phone.number, inquiry)}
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
              })
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
                No salesman or phone numbers saved yet. Tap Edit to add one.
              </p>
            )}
          </div>

          {laptop.notes && (
            <div className="form-section">
              <h3 className="form-section-title">Notes</h3>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 14 }}>{laptop.notes}</p>
            </div>
          )}
        </div>

        <div className="modal-footer" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onEdit(laptop)}
          >
            <EditIcon size={15} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onDuplicate(laptop)}
          >
            <CloneIcon size={15} />
            <span>Duplicate</span>
          </button>
          {canLogSameSalesman && onLogAnotherSameSalesman && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onLogAnotherSameSalesman(laptop)}
            >
              <span>+ Same Salesman</span>
            </button>
          )}
          <button
            type="button"
            className={`btn btn-sm ${isCompared ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onToggleCompare(laptop.id)}
          >
            <CompareIcon size={15} />
            <span>{isCompared ? 'Comparing' : 'Compare'}</span>
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => onDelete(laptop)}
          >
            <TrashIcon size={15} />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
