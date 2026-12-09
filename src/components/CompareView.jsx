import React, { useMemo } from 'react';
import {
  CheckIcon,
  CompareIcon,
  LaptopIcon,
  PhoneIcon,
  WhatsAppIcon,
} from './Icons.jsx';
import { usePhotoUrl } from '../hooks/usePhotoUrl.js';
import { formatPrice, getStockMeta } from '../utils/formatters.js';
import {
  buildLaptopInquiryMessage,
  buildWhatsAppUrl,
  getContactDisplayName,
  sanitizeTelHref,
} from '../utils/phoneUtils.js';

function ComparePhotoCell({ photoId, label }) {
  const { url } = usePhotoUrl(photoId, true);
  if (!url) {
    return (
      <div
        style={{
          width: 72,
          height: 54,
          borderRadius: 8,
          background: 'var(--bg-inset)',
          display: 'grid',
          placeItems: 'center',
          color: 'var(--ink-muted)',
        }}
      >
        <LaptopIcon size={20} />
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={label}
      style={{
        width: 72,
        height: 54,
        objectFit: 'cover',
        borderRadius: 8,
        border: '1px solid var(--border)',
      }}
    />
  );
}

export function CompareView({
  laptops,
  shops,
  compareIds,
  onToggleCompare,
  onOpenDetail,
}) {
  const shopMap = useMemo(() => {
    const map = new Map();
    for (const s of shops) map.set(s.id, s);
    return map;
  }, [shops]);

  const selectedLaptops = useMemo(() => {
    const selected = laptops.filter((l) => compareIds.includes(l.id));
    if (selected.length >= 2) return selected.slice(0, 4);

    // Helpful fallback: if user hasn't picked 2 yet, pre-fill up to 3 shortlisted or recent laptops
    if (compareIds.length === 0 && laptops.length >= 2) {
      const prioritized = [...laptops].sort((a, b) => {
        if (Boolean(b.shortlisted) !== Boolean(a.shortlisted)) return b.shortlisted ? 1 : -1;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      return prioritized.slice(0, 3);
    }
    return selected;
  }, [compareIds, laptops]);

  const lowestPrice = useMemo(() => {
    const prices = selectedLaptops
      .map((l) => l.price)
      .filter((p) => typeof p === 'number' && Number.isFinite(p));
    return prices.length > 1 ? Math.min(...prices) : null;
  }, [selectedLaptops]);

  if (laptops.length < 2) {
    return (
      <section aria-labelledby="compare-view-heading">
        <div className="view-header">
          <div>
            <h1 id="compare-view-heading" className="view-title">
              Compare Specs
            </h1>
            <p className="view-subtitle">Side-by-side matrix of your logged laptop candidates.</p>
          </div>
        </div>
        <div className="empty-state">
          <div className="empty-state-icon">
            <CompareIcon size={26} />
          </div>
          <h2>Log at least 2 laptops to compare</h2>
          <p>
            Once you log two or more laptops, compare prices, CPU, GPU, RAM, storage, warranty,
            and shop contacts side by side.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="compare-view-heading">
      <div className="view-header">
        <div>
          <h1 id="compare-view-heading" className="view-title">
            Compare Specs
          </h1>
          <p className="view-subtitle">
            Pick up to 4 laptops below. Swipe horizontally on small screens.
          </p>
        </div>
      </div>

      <div className="compare-picker">
        <span className="field-label">Select laptops to compare ({selectedLaptops.length} shown):</span>
        <div className="chip-grid">
          {laptops.map((l) => {
            const active = selectedLaptops.some((s) => s.id === l.id);
            const checked = compareIds.includes(l.id);
            const title = [l.brand, l.model].filter(Boolean).join(' ') || 'Untitled Laptop';
            return (
              <button
                key={l.id}
                type="button"
                className={`spec-chip ${checked ? 'is-selected' : ''}`}
                aria-pressed={checked}
                onClick={() => onToggleCompare(l.id)}
              >
                {(checked || active) && <CheckIcon size={14} />}
                <span>{title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedLaptops.length < 2 ? (
        <div className="empty-state">
          <h2>Select at least 2 laptops above</h2>
          <p>Tap one more laptop chip to show the side-by-side comparison table.</p>
        </div>
      ) : (
        <div className="compare-scroll">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col">Model</th>
                {selectedLaptops.map((laptop) => {
                  const title =
                    [laptop.brand, laptop.model].filter(Boolean).join(' ') || 'Untitled Laptop';
                  return (
                    <td key={laptop.id}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <ComparePhotoCell photoId={laptop.photoIds?.[0] || ''} label={title} />
                        <button
                          type="button"
                          style={{
                            textAlign: 'left',
                            fontWeight: 800,
                            fontSize: 14,
                            color: 'var(--accent-ink)',
                          }}
                          onClick={() => onOpenDetail(laptop)}
                        >
                          {title}
                        </button>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Shop</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id}>{shopMap.get(l.shopId)?.name || '—'}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">Price</th>
                {selectedLaptops.map((l) => {
                  const isBest = lowestPrice !== null && l.price === lowestPrice;
                  return (
                    <td
                      key={l.id}
                      className={`tabular ${isBest ? 'compare-best-price' : ''}`}
                      style={{ fontWeight: 800 }}
                    >
                      {formatPrice(l.price, l.currency)}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row">Stock</th>
                {selectedLaptops.map((l) => {
                  const st = getStockMeta(l.stockStatus);
                  return (
                    <td key={l.id}>
                      {st ? <span className={`stock-badge stock-${st.id}`}>{st.label}</span> : '—'}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th scope="row">Warranty</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id}>{l.warranty || '—'}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">CPU</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id} className="mono">
                    {[l.specs?.cpuFamily, l.specs?.cpuModel].filter(Boolean).join(' ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">GPU</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id} className="mono">
                    {[l.specs?.gpu, l.specs?.gpuVram].filter(Boolean).join(' ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">RAM</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id} className="mono">
                    {[l.specs?.ramSize, l.specs?.ramType].filter(Boolean).join(' ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">RAM Config</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id} className="mono">
                    {l.specs?.ramConfig || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">RAM Speed</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id} className="mono">
                    {l.specs?.ramSpeed || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Storage</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id} className="mono">
                    {[l.specs?.storageSize, l.specs?.storageType].filter(Boolean).join(' ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Display</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id} className="mono">
                    {[l.specs?.screenSize, l.specs?.screenPanel, l.specs?.screenRefresh]
                      .filter(Boolean)
                      .join(' ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">OS</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id}>{l.specs?.os || '—'}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">Extras</th>
                {selectedLaptops.map((l) => (
                  <td key={l.id}>{l.extras?.length ? l.extras.join(', ') : '—'}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">Contact</th>
                {selectedLaptops.map((l) => {
                  const phones = l.phones || [];
                  const first = phones.find((p) => (p.number || '').trim()) || phones[0] || null;
                  const wa = phones.find((p) => (p.number || '').trim() && p.isWhatsApp) || first;
                  const shopName = shopMap.get(l.shopId)?.name || '';
                  if (!first) return <td key={l.id}>—</td>;
                  const contactName = getContactDisplayName(first);
                  const hasNumber = Boolean((first.number || '').trim());
                  return (
                    <td key={l.id}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        {contactName && (
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-primary)' }}>
                            {contactName}
                          </span>
                        )}
                        {hasNumber && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            <a href={sanitizeTelHref(first.number)} className="phone-action-link is-call">
                              <PhoneIcon size={13} />
                              <span>Call</span>
                            </a>
                            {wa && (wa.number || '').trim() && (
                              <a
                                href={buildWhatsAppUrl(
                                  wa.number,
                                  buildLaptopInquiryMessage(l, shopName, wa)
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="phone-action-link is-wa"
                              >
                                <WhatsAppIcon size={13} />
                                <span>WA</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
