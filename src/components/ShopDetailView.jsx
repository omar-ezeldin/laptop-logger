import React, { useMemo, useState } from 'react';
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
  getContactMatchKey,
  getContactSubtitle,
  getShopSalespeople,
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
  onAddLaptopWithSalesman,
  onOpenLaptopDetail,
  onToggleShortlist,
  onToggleCompare,
  onOpenLightbox,
  onCopyText,
}) {
  const [salesmanFilterKey, setSalesmanFilterKey] = useState('all');

  const salespeople = useMemo(
    () => (shop ? getShopSalespeople(shop, laptops) : []),
    [laptops, shop]
  );

  const laptopSalespeople = useMemo(
    () => salespeople.filter((sp) => sp.laptopCount > 0),
    [salespeople]
  );

  const filteredLaptops = useMemo(() => {
    if (salesmanFilterKey === 'all') return laptops;
    return laptops.filter((laptop) =>
      (laptop.phones || []).some((p) => getContactMatchKey(p) === salesmanFilterKey)
    );
  }, [laptops, salesmanFilterKey]);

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

        {salespeople.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="field-label">Salespeople &amp; Contacts ({salespeople.length})</span>
            {salespeople.map((person) => {
              const displayName = getContactDisplayName(person);
              const subtitle = getContactSubtitle(person);
              const hasNumber = Boolean((person.number || '').trim());
              return (
                <div key={person.key} className="phone-contact-card">
                  <div className="phone-contact-meta">
                    <span className="phone-contact-label">
                      {displayName}
                      {subtitle ? ` · ${subtitle}` : ''}
                      {person.laptopCount > 0
                        ? ` · ${person.laptopCount} laptop${person.laptopCount === 1 ? '' : 's'}`
                        : ''}
                    </span>
                    {hasNumber && <span className="phone-contact-number">{person.number}</span>}
                  </div>
                  <div className="phone-contact-btns">
                    {hasNumber && (
                      <>
                        <a href={sanitizeTelHref(person.number)} className="phone-action-link is-call">
                          <PhoneIcon size={14} />
                          <span>Call</span>
                        </a>
                        {person.isWhatsApp && (
                          <a
                            href={buildWhatsAppUrl(person.number)}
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
                          onClick={() => onCopyText(person.number, 'Phone number copied')}
                          aria-label={`Copy ${person.number}`}
                        >
                          <CopyIcon size={14} />
                        </button>
                      </>
                    )}
                    {onAddLaptopWithSalesman && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onAddLaptopWithSalesman(shop.id, person)}
                      >
                        <PlusIcon size={14} />
                        <span>Log with {displayName}</span>
                      </button>
                    )}
                  </div>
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

      <div className="view-header" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <h2 className="view-title" style={{ fontSize: 18 }}>
            Laptops at this Shop ({filteredLaptops.length})
          </h2>
        </div>

        {laptopSalespeople.length >= 2 && (
          <div className="chip-scroll-row" role="group" aria-label="Filter by salesman">
            <button
              type="button"
              className={`filter-pill ${salesmanFilterKey === 'all' ? 'is-selected' : ''}`}
              onClick={() => setSalesmanFilterKey('all')}
            >
              All ({laptops.length})
            </button>
            {laptopSalespeople.map((sp) => (
              <button
                key={sp.key}
                type="button"
                className={`filter-pill ${salesmanFilterKey === sp.key ? 'is-selected' : ''}`}
                onClick={() => setSalesmanFilterKey(sp.key)}
              >
                {getContactDisplayName(sp)} ({sp.laptopCount})
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredLaptops.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <LaptopIcon size={26} />
          </div>
          <h2>
            {laptops.length === 0
              ? `No laptops logged at ${shop.name} yet`
              : 'No laptops match this salesman filter'}
          </h2>
          <p>
            {laptops.length === 0
              ? 'Tap below to record the first laptop you inspect in this store.'
              : 'Tap All above or log another laptop with this salesman.'}
          </p>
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
          {filteredLaptops.map((laptop) => (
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
