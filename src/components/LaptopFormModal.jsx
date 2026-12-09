import React, { useEffect, useMemo, useState } from 'react';
import {
  CameraIcon,
  CheckIcon,
  CloseIcon,
  GalleryIcon,
  PlusIcon,
  ShopIcon,
  StarIcon,
  TrashIcon,
} from './Icons.jsx';
import { ChipSelect } from './ChipSelect.jsx';
import { usePhotoUrl } from '../hooks/usePhotoUrl.js';
import { processImageFile } from '../utils/imageProcessor.js';
import { generateId } from '../utils/formatters.js';
import { normalizePhoneKey } from '../utils/phoneUtils.js';
import {
  BRANDS,
  BUNDLE_EXTRAS,
  CPU_FAMILIES,
  CURRENCIES,
  GPUS,
  GPU_VRAMS,
  OS_OPTIONS,
  PHONE_LABELS,
  PHOTO_CAPTIONS,
  RAM_SIZES,
  RAM_TYPES,
  SCREEN_PANELS,
  SCREEN_REFRESH,
  SCREEN_SIZES,
  STOCK_STATUSES,
  STORAGE_SIZES,
  STORAGE_TYPES,
  WARRANTY_OPTIONS,
  createEmptyLaptopDraft,
} from '../utils/specPresets.js';

function ExistingPhotoThumb({
  photoId,
  caption,
  isCover,
  onSetCover,
  onRemove,
  onCaptionChange,
}) {
  const { url, photoMeta } = usePhotoUrl(photoId, true);
  const currentCaption = caption ?? photoMeta?.caption ?? '';

  return (
    <div className="photo-thumb-card">
      <div className="photo-thumb-frame">
        {url ? <img src={url} alt={currentCaption || 'Laptop photo'} /> : null}
        <button
          type="button"
          className={`photo-cover-btn ${isCover ? 'is-cover' : ''}`}
          onClick={onSetCover}
        >
          {isCover ? 'Cover' : 'Make Cover'}
        </button>
        <button
          type="button"
          className="photo-remove-btn"
          aria-label="Remove photo"
          onClick={onRemove}
        >
          <CloseIcon size={14} />
        </button>
      </div>
      <input
        type="text"
        className="photo-caption-input"
        placeholder="Caption (e.g. Price tag)"
        value={currentCaption}
        onChange={(e) => onCaptionChange(e.target.value)}
      />
    </div>
  );
}

function PendingPhotoThumb({
  photo,
  isCover,
  onSetCover,
  onRemove,
  onCaptionChange,
}) {
  return (
    <div className="photo-thumb-card">
      <div className="photo-thumb-frame">
        <img src={photo.previewUrl} alt={photo.caption || 'New laptop photo'} />
        <button
          type="button"
          className={`photo-cover-btn ${isCover ? 'is-cover' : ''}`}
          onClick={onSetCover}
        >
          {isCover ? 'Cover' : 'Make Cover'}
        </button>
        <button
          type="button"
          className="photo-remove-btn"
          aria-label="Remove photo"
          onClick={onRemove}
        >
          <CloseIcon size={14} />
        </button>
      </div>
      <input
        type="text"
        className="photo-caption-input"
        list="photo-caption-suggestions"
        placeholder="Caption (e.g. Spec sticker)"
        value={photo.caption}
        onChange={(e) => onCaptionChange(e.target.value)}
      />
    </div>
  );
}

export function LaptopFormModal({
  open,
  initialLaptop,
  preselectedShopId,
  shops,
  allLaptops,
  defaultCurrency,
  onSaveShop,
  onSaveLaptop,
  onClose,
}) {
  const isEditing = Boolean(initialLaptop?.id);

  const [draft, setDraft] = useState(() => createEmptyLaptopDraft(preselectedShopId, defaultCurrency));
  const [creatingShopInline, setCreatingShopInline] = useState(false);
  const [inlineShopName, setInlineShopName] = useState('');
  const [inlineShopLocation, setInlineShopLocation] = useState('');
  const [inlineShopPhone, setInlineShopPhone] = useState('');

  const [pendingPhotos, setPendingPhotos] = useState([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState([]);
  const [updatedCaptions, setUpdatedCaptions] = useState({});
  const [coverPhotoId, setCoverPhotoId] = useState('');
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialLaptop) {
      setDraft({
        ...createEmptyLaptopDraft(initialLaptop.shopId, defaultCurrency),
        ...initialLaptop,
        price: initialLaptop.price ?? '',
        specs: {
          ...createEmptyLaptopDraft().specs,
          ...(initialLaptop.specs || {}),
        },
        phones: (initialLaptop.phones || []).map((p) => ({ ...p })),
        extras: [...(initialLaptop.extras || [])],
        photoIds: [...(initialLaptop.photoIds || [])],
      });
      setCoverPhotoId(initialLaptop.photoIds?.[0] || '');
      setCreatingShopInline(false);
    } else {
      const targetShopId = preselectedShopId || shops[0]?.id || '';
      setDraft(createEmptyLaptopDraft(targetShopId, defaultCurrency));
      setCoverPhotoId('');
      setCreatingShopInline(shops.length === 0 && !preselectedShopId);
    }
    setInlineShopName('');
    setInlineShopLocation('');
    setInlineShopPhone('');
    setPendingPhotos([]);
    setRemovedPhotoIds([]);
    setUpdatedCaptions({});
    setFormError('');
  }, [defaultCurrency, initialLaptop, open, preselectedShopId, shops]);

  useEffect(() => {
    return () => {
      for (const photo of pendingPhotos) {
        if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
      }
    };
  }, [pendingPhotos]);

  const selectedShop = useMemo(
    () => shops.find((s) => s.id === draft.shopId) || null,
    [draft.shopId, shops]
  );

  // Quick-fill phone suggestions from selected shop and sibling laptops in the same shop
  const suggestedShopPhones = useMemo(() => {
    if (!draft.shopId || creatingShopInline) return [];
    const seenKeys = new Set((draft.phones || []).map((p) => normalizePhoneKey(p.number)));
    const suggestions = [];
    const candidates = [
      ...(selectedShop?.phones || []),
      ...allLaptops
        .filter((l) => l.shopId === draft.shopId)
        .flatMap((l) => l.phones || []),
    ];

    for (const phone of candidates) {
      const key = normalizePhoneKey(phone.number);
      if (!key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      suggestions.push(phone);
    }
    return suggestions;
  }, [allLaptops, creatingShopInline, draft.phones, draft.shopId, selectedShop]);

  if (!open) return null;

  const updateSpec = (key, value) => {
    setDraft((prev) => ({
      ...prev,
      specs: {
        ...prev.specs,
        [key]: value,
      },
    }));
  };

  const toggleExtra = (extra) => {
    setDraft((prev) => {
      const exists = prev.extras.includes(extra);
      return {
        ...prev,
        extras: exists ? prev.extras.filter((e) => e !== extra) : [...prev.extras, extra],
      };
    });
  };

  const handlePhotoFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setProcessingPhotos(true);
    setFormError('');
    try {
      const processed = [];
      for (const file of files) {
        const result = await processImageFile(file);
        const id = generateId();
        const previewUrl = URL.createObjectURL(result.thumbBlob);
        processed.push({
          id,
          ...result,
          previewUrl,
          caption: '',
        });
      }
      setPendingPhotos((prev) => {
        const next = [...prev, ...processed];
        if (!coverPhotoId && draft.photoIds.length === 0 && next.length > 0) {
          setCoverPhotoId(next[0].id);
        }
        return next;
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to process selected photo.');
    } finally {
      setProcessingPhotos(false);
    }
  };

  const addPhoneRow = (prefill = null) => {
    setDraft((prev) => ({
      ...prev,
      phones: [
        ...prev.phones,
        {
          id: generateId(),
          number: prefill?.number || '',
          label: prefill?.label || 'Salesman',
          isWhatsApp: prefill?.isWhatsApp ?? true,
        },
      ],
    }));
  };

  const updatePhoneRow = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      phones: prev.phones.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const removePhoneRow = (id) => {
    setDraft((prev) => ({
      ...prev,
      phones: prev.phones.filter((p) => p.id !== id),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!draft.brand.trim() && !draft.model.trim()) {
      setFormError('Please pick a brand or enter the laptop model name.');
      return;
    }

    let finalShopId = draft.shopId;
    if (creatingShopInline || !finalShopId) {
      if (!inlineShopName.trim()) {
        setFormError('Please select a shop or enter a new shop name.');
        return;
      }
    }

    setSaving(true);
    try {
      const cleanPhones = (draft.phones || [])
        .map((p) => ({
          id: p.id || generateId(),
          number: (p.number || '').trim(),
          label: (p.label || '').trim() || 'Contact',
          isWhatsApp: Boolean(p.isWhatsApp),
        }))
        .filter((p) => p.number.length > 0);

      if (creatingShopInline || !finalShopId) {
        const inlinePhones = inlineShopPhone.trim()
          ? [
              {
                id: generateId(),
                number: inlineShopPhone.trim(),
                label: 'Shop Line',
                isWhatsApp: true,
              },
            ]
          : [];
        const createdShop = await onSaveShop({
          name: inlineShopName.trim(),
          location: inlineShopLocation.trim(),
          phones: inlinePhones,
          notes: '',
        });
        finalShopId = createdShop.id;
      }

      const parsedPrice =
        draft.price === '' || draft.price === null ? null : Number(draft.price);

      await onSaveLaptop(
        {
          ...draft,
          shopId: finalShopId,
          brand: draft.brand.trim(),
          model: draft.model.trim() || `${draft.brand.trim()} Laptop`,
          sku: draft.sku.trim(),
          price: Number.isFinite(parsedPrice) ? parsedPrice : null,
          phones: cleanPhones,
          coverPhotoId,
        },
        {
          pendingPhotos,
          removedPhotoIds,
          updatedCaptions,
        }
      );

      onClose();
    } catch (err) {
      setFormError(err?.message || 'Failed to save laptop.');
    } finally {
      setSaving(false);
    }
  };

  const remainingExistingIds = (draft.photoIds || []).filter(
    (id) => !removedPhotoIds.includes(id)
  );

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="laptop-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <form className="modal-sheet" onSubmit={handleSubmit}>
        <div className="modal-header">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <h2 id="laptop-form-title" className="modal-title">
            {isEditing ? 'Edit Laptop' : 'Log Laptop'}
          </h2>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        <div className="modal-body">
          {formError && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              {formError}
            </div>
          )}

          {/* Section: Shop */}
          <div className="form-section">
            <h3 className="form-section-title">Shop</h3>

            {shops.length > 0 && (
              <div className="chip-grid" role="group" aria-label="Select shop">
                {shops.map((shop) => {
                  const selected = !creatingShopInline && draft.shopId === shop.id;
                  return (
                    <button
                      key={shop.id}
                      type="button"
                      className={`spec-chip ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => {
                        setCreatingShopInline(false);
                        setDraft((prev) => ({ ...prev, shopId: shop.id }));
                      }}
                    >
                      <ShopIcon size={14} />
                      <span>{shop.name}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={`spec-chip ${creatingShopInline ? 'is-selected' : ''}`}
                  aria-pressed={creatingShopInline}
                  onClick={() => setCreatingShopInline((prev) => !prev)}
                >
                  <PlusIcon size={14} />
                  <span>New Shop</span>
                </button>
              </div>
            )}

            {(creatingShopInline || shops.length === 0) && (
              <div className="inline-new-shop-box">
                <label className="field-group">
                  <span className="field-label">New Shop Name *</span>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g. Apex Tech Hub"
                    value={inlineShopName}
                    onChange={(e) => setInlineShopName(e.target.value)}
                  />
                </label>
                <div className="field-row-2">
                  <label className="field-group">
                    <span className="field-label">Mall / Floor / Unit</span>
                    <input
                      type="text"
                      className="text-input"
                      placeholder="e.g. Floor 2, Unit B14"
                      value={inlineShopLocation}
                      onChange={(e) => setInlineShopLocation(e.target.value)}
                    />
                  </label>
                  <label className="field-group">
                    <span className="field-label">Shop Phone (optional)</span>
                    <input
                      type="tel"
                      className="text-input"
                      placeholder="+1 555..."
                      value={inlineShopPhone}
                      onChange={(e) => setInlineShopPhone(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Section: Identity, Price & Retail Status */}
          <div className="form-section">
            <h3 className="form-section-title">Model, Price &amp; Warranty</h3>

            <ChipSelect
              label="Brand"
              options={BRANDS}
              value={draft.brand}
              onChange={(val) => setDraft((prev) => ({ ...prev, brand: val }))}
              customPlaceholder="Enter brand (e.g. Framework)"
            />

            <div className="field-row-2">
              <label className="field-group">
                <span className="field-label">Model Name *</span>
                <input
                  type="text"
                  className="text-input"
                  placeholder="e.g. Legion Slim 5 16"
                  value={draft.model}
                  onChange={(e) => setDraft((prev) => ({ ...prev, model: e.target.value }))}
                />
              </label>

              <label className="field-group">
                <span className="field-label">Part / SKU (optional)</span>
                <input
                  type="text"
                  className="text-input"
                  placeholder="e.g. 83DH003NUS"
                  value={draft.sku}
                  onChange={(e) => setDraft((prev) => ({ ...prev, sku: e.target.value }))}
                />
              </label>
            </div>

            <div className="field-group">
              <span className="field-label">Price</span>
              <div className="field-row-price">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  className="text-input tabular"
                  placeholder="0"
                  value={draft.price}
                  onChange={(e) => setDraft((prev) => ({ ...prev, price: e.target.value }))}
                />
                <select
                  className="select-input"
                  value={draft.currency}
                  onChange={(e) => setDraft((prev) => ({ ...prev, currency: e.target.value }))}
                  aria-label="Currency"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Availability</span>
              <div className="chip-grid" role="group" aria-label="Availability">
                {STOCK_STATUSES.map((status) => {
                  const selected = draft.stockStatus === status.id;
                  return (
                    <button
                      key={status.id}
                      type="button"
                      className={`spec-chip ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => setDraft((prev) => ({ ...prev, stockStatus: status.id }))}
                    >
                      {selected && <CheckIcon size={14} />}
                      <span>{status.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <ChipSelect
              label="Warranty"
              options={WARRANTY_OPTIONS}
              value={draft.warranty}
              onChange={(val) => setDraft((prev) => ({ ...prev, warranty: val }))}
              customPlaceholder="e.g. 3 Yr ProSupport"
            />

            <div className="field-group">
              <span className="field-label">Box &amp; Bundle Extras</span>
              <div className="chip-grid">
                {BUNDLE_EXTRAS.map((extra) => {
                  const selected = draft.extras.includes(extra);
                  return (
                    <button
                      key={extra}
                      type="button"
                      className={`spec-chip ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => toggleExtra(extra)}
                    >
                      {selected && <CheckIcon size={14} />}
                      <span>{extra}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section: Choose Specs */}
          <div className="form-section">
            <h3 className="form-section-title">Choose Specs</h3>

            <ChipSelect
              label="CPU Family"
              options={CPU_FAMILIES}
              value={draft.specs.cpuFamily}
              onChange={(val) => updateSpec('cpuFamily', val)}
              customPlaceholder="e.g. Ryzen 7 AI 350"
            />

            <label className="field-group">
              <span className="field-label">Exact CPU Chip (optional)</span>
              <input
                type="text"
                className="text-input"
                placeholder="e.g. 14650HX, 155H, 8845HS"
                value={draft.specs.cpuModel}
                onChange={(e) => updateSpec('cpuModel', e.target.value)}
              />
            </label>

            <ChipSelect
              label="Graphics (GPU)"
              options={GPUS}
              value={draft.specs.gpu}
              onChange={(val) => updateSpec('gpu', val)}
              customPlaceholder="e.g. RTX 4080"
            />

            {draft.specs.gpu && draft.specs.gpu !== 'Integrated' && (
              <ChipSelect
                label="GPU VRAM"
                options={GPU_VRAMS}
                value={draft.specs.gpuVram}
                onChange={(val) => updateSpec('gpuVram', val)}
                customPlaceholder="e.g. 12GB"
              />
            )}

            <ChipSelect
              label="RAM Capacity"
              options={RAM_SIZES}
              value={draft.specs.ramSize}
              onChange={(val) => updateSpec('ramSize', val)}
              customPlaceholder="e.g. 48GB"
            />

            <ChipSelect
              label="RAM Type"
              options={RAM_TYPES}
              value={draft.specs.ramType}
              onChange={(val) => updateSpec('ramType', val)}
              customPlaceholder="e.g. DDR5-5600"
            />

            <ChipSelect
              label="SSD Storage"
              options={STORAGE_SIZES}
              value={draft.specs.storageSize}
              onChange={(val) => updateSpec('storageSize', val)}
              customPlaceholder="e.g. 1.5TB"
            />

            <ChipSelect
              label="Storage Type"
              options={STORAGE_TYPES}
              value={draft.specs.storageType}
              onChange={(val) => updateSpec('storageType', val)}
              customPlaceholder="e.g. Gen5 NVMe"
            />

            <ChipSelect
              label="Screen Size"
              options={SCREEN_SIZES}
              value={draft.specs.screenSize}
              onChange={(val) => updateSpec('screenSize', val)}
              customPlaceholder='e.g. 14.5"'
            />

            <ChipSelect
              label="Panel Type"
              options={SCREEN_PANELS}
              value={draft.specs.screenPanel}
              onChange={(val) => updateSpec('screenPanel', val)}
              customPlaceholder="e.g. AMOLED 2.8K"
            />

            <ChipSelect
              label="Refresh Rate"
              options={SCREEN_REFRESH}
              value={draft.specs.screenRefresh}
              onChange={(val) => updateSpec('screenRefresh', val)}
              customPlaceholder="e.g. 300Hz"
            />

            <ChipSelect
              label="Operating System"
              options={OS_OPTIONS}
              value={draft.specs.os}
              onChange={(val) => updateSpec('os', val)}
              customPlaceholder="e.g. Ubuntu"
            />
          </div>

          {/* Section: Photos */}
          <div className="form-section">
            <h3 className="form-section-title">Photos</h3>

            <div className="photo-capture-row">
              <label className="photo-upload-btn">
                <CameraIcon size={18} />
                <span>Take Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => {
                    handlePhotoFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>

              <label className="photo-upload-btn is-secondary">
                <GalleryIcon size={18} />
                <span>From Gallery</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    handlePhotoFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <datalist id="photo-caption-suggestions">
              {PHOTO_CAPTIONS.map((cap) => (
                <option key={cap} value={cap} />
              ))}
            </datalist>

            {processingPhotos && (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--accent-ink)', fontWeight: 700 }}>
                Compressing and saving photo previews...
              </p>
            )}

            {(remainingExistingIds.length > 0 || pendingPhotos.length > 0) && (
              <div className="photo-preview-strip">
                {remainingExistingIds.map((photoId) => (
                  <ExistingPhotoThumb
                    key={photoId}
                    photoId={photoId}
                    caption={updatedCaptions[photoId]}
                    isCover={coverPhotoId === photoId}
                    onSetCover={() => setCoverPhotoId(photoId)}
                    onRemove={() => {
                      setRemovedPhotoIds((prev) => [...prev, photoId]);
                      if (coverPhotoId === photoId) setCoverPhotoId('');
                    }}
                    onCaptionChange={(val) =>
                      setUpdatedCaptions((prev) => ({ ...prev, [photoId]: val }))
                    }
                  />
                ))}

                {pendingPhotos.map((photo) => (
                  <PendingPhotoThumb
                    key={photo.id}
                    photo={photo}
                    isCover={coverPhotoId === photo.id}
                    onSetCover={() => setCoverPhotoId(photo.id)}
                    onRemove={() => {
                      if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
                      setPendingPhotos((prev) => prev.filter((p) => p.id !== photo.id));
                      if (coverPhotoId === photo.id) setCoverPhotoId('');
                    }}
                    onCaptionChange={(val) =>
                      setPendingPhotos((prev) =>
                        prev.map((p) => (p.id === photo.id ? { ...p, caption: val } : p))
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>

          {/* Section: Phone Numbers (Per Laptop) */}
          <div className="form-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 className="form-section-title">Phone Numbers for This Laptop</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => addPhoneRow()}
              >
                <PlusIcon size={14} />
                <span>Add Number</span>
              </button>
            </div>

            {suggestedShopPhones.length > 0 && (
              <div className="field-group">
                <span className="field-label">Quick-copy from {selectedShop?.name}:</span>
                <div className="chip-grid">
                  {suggestedShopPhones.map((sp) => (
                    <button
                      key={sp.id || sp.number}
                      type="button"
                      className="spec-chip"
                      onClick={() => addPhoneRow(sp)}
                    >
                      <PlusIcon size={13} />
                      <span>
                        {sp.label ? `${sp.label}: ` : ''}
                        {sp.number}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {draft.phones.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
                Add salesman mobile, WhatsApp, or shop extension specific to this laptop.
              </p>
            ) : (
              draft.phones.map((phone) => (
                <div key={phone.id} className="phone-row-editor">
                  <div className="phone-row-inputs">
                    <input
                      type="tel"
                      className="text-input"
                      placeholder="Phone number (e.g. +1 555...)"
                      value={phone.number}
                      onChange={(e) => updatePhoneRow(phone.id, { number: e.target.value })}
                    />
                    <input
                      type="text"
                      className="text-input"
                      list="phone-label-suggestions"
                      placeholder="Label (e.g. Salesman)"
                      value={phone.label}
                      onChange={(e) => updatePhoneRow(phone.id, { label: e.target.value })}
                    />
                  </div>
                  <div className="phone-row-controls">
                    <label className="checkbox-pill">
                      <input
                        type="checkbox"
                        checked={Boolean(phone.isWhatsApp)}
                        onChange={(e) =>
                          updatePhoneRow(phone.id, { isWhatsApp: e.target.checked })
                        }
                      />
                      <span>Has WhatsApp</span>
                    </label>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => removePhoneRow(phone.id)}
                    >
                      <TrashIcon size={14} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))
            )}

            <datalist id="phone-label-suggestions">
              {PHONE_LABELS.map((lbl) => (
                <option key={lbl} value={lbl} />
              ))}
            </datalist>
          </div>

          {/* Section: Notes & Shortlist */}
          <div className="form-section">
            <h3 className="form-section-title">Notes &amp; Shortlist</h3>

            <button
              type="button"
              className={`spec-chip ${draft.shortlisted ? 'is-selected' : ''}`}
              aria-pressed={Boolean(draft.shortlisted)}
              onClick={() => setDraft((prev) => ({ ...prev, shortlisted: !prev.shortlisted }))}
              style={{ alignSelf: 'flex-start' }}
            >
              <StarIcon size={15} filled={Boolean(draft.shortlisted)} />
              <span>{draft.shortlisted ? 'Shortlisted Candidate' : 'Mark as Shortlisted'}</span>
            </button>

            <label className="field-group">
              <span className="field-label">Shopping Notes</span>
              <textarea
                className="textarea-input"
                placeholder="Promotions, installment terms, keyboard layout, display brightness impressions..."
                value={draft.notes}
                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </label>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            style={{ flex: 1 }}
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ flex: 2 }}
            disabled={saving || processingPhotos}
          >
            {saving ? 'Saving...' : isEditing ? 'Update Laptop' : 'Save Laptop'}
          </button>
        </div>
      </form>
    </div>
  );
}
