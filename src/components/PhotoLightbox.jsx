import React, { useEffect } from 'react';
import { ArrowLeftIcon, CloseIcon } from './Icons.jsx';
import { usePhotoUrl } from '../hooks/usePhotoUrl.js';

export function PhotoLightbox({ photoIds = [], activeIndex = 0, onChangeIndex, onClose }) {
  const currentId = photoIds[activeIndex];
  const { url, photoMeta } = usePhotoUrl(currentId, false);

  useEffect(() => {
    if (!currentId) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && activeIndex > 0) onChangeIndex(activeIndex - 1);
      if (e.key === 'ArrowRight' && activeIndex < photoIds.length - 1) onChangeIndex(activeIndex + 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, currentId, onChangeIndex, onClose, photoIds.length]);

  if (!currentId) return null;

  return (
    <div className="lightbox-backdrop" role="dialog" aria-modal="true" aria-label="Photo viewer">
      <div className="lightbox-bar">
        <span className="tabular" style={{ fontSize: 14, fontWeight: 700 }}>
          {activeIndex + 1} / {photoIds.length}
          {photoMeta?.caption ? ` — ${photoMeta.caption}` : ''}
        </span>
        <button
          type="button"
          className="icon-btn"
          style={{ color: '#FFFFFF', background: 'rgba(255,255,255,0.12)' }}
          onClick={onClose}
          aria-label="Close photo viewer"
        >
          <CloseIcon size={20} />
        </button>
      </div>

      <div className="lightbox-stage">
        {url ? (
          <img src={url} alt={photoMeta?.caption || 'Laptop showroom photo'} />
        ) : (
          <span>Loading full image...</span>
        )}
      </div>

      {photoIds.length > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '12px 16px 24px',
            gap: 12,
          }}
        >
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={activeIndex === 0}
            onClick={() => onChangeIndex(activeIndex - 1)}
          >
            <ArrowLeftIcon size={16} />
            <span>Previous</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={activeIndex >= photoIds.length - 1}
            onClick={() => onChangeIndex(activeIndex + 1)}
          >
            <span>Next</span>
          </button>
        </div>
      )}
    </div>
  );
}
