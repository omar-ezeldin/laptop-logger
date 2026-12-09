import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftIcon,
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
import { formatPrice, generateId } from '../utils/formatters.js';
import {
  getContactDisplayName,
  getContactMatchKey,
  getShopSalespeople,
} from '../utils/phoneUtils.js';
import {
  BRANDS,
  BUNDLE_EXTRAS,
  CPU_FAMILIES,
  CURRENCIES,
  GPUS,
  GPU_VRAMS,
  MODEL_SERIES_BY_BRAND,
  OS_OPTIONS,
  PHONE_LABELS,
  PHOTO_CAPTIONS,
  RAM_CONFIGS,
  RAM_SIZES,
  RAM_SPEEDS,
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

const WIZARD_STEPS = [
  { id: 'shop', shortLabel: 'Shop', title: 'Which shop is this at?', hint: 'Tap a saved shop to continue, add a new one, or skip if unknown.' },
  { id: 'brand', shortLabel: 'Brand', title: 'What brand is the laptop?', hint: 'Tap a brand preset to continue, or skip if unsure.' },
  { id: 'model', shortLabel: 'Model', title: 'What is the model name?', hint: 'Pick a series preset or type the model name and optional SKU.' },
  { id: 'price', shortLabel: 'Price', title: 'What is the price?', hint: 'Enter the quoted price and currency, or skip to fill later.' },
  { id: 'cpu', shortLabel: 'CPU', title: 'Which processor (CPU)?', hint: 'Choose a CPU family and optional chip number.' },
  { id: 'gpu', shortLabel: 'GPU', title: 'Which graphics card (GPU)?', hint: 'Pick Integrated or a dedicated GPU. Leave unset if unknown.' },
  { id: 'ram', shortLabel: 'RAM', title: 'RAM size, slots & speed?', hint: 'Choose capacity, slot layout (2 slots / on-board), speed, or type—skip anything unknown.' },
  { id: 'storage', shortLabel: 'Storage', title: 'How much SSD storage?', hint: 'Choose storage capacity and optional drive type.' },
  { id: 'display', shortLabel: 'Display', title: 'What screen specs?', hint: 'Pick size, panel, or refresh rate—leave any unknown option unset.' },
  { id: 'photos', shortLabel: 'Photos', title: 'Take or attach photos', hint: 'Snap the laptop, spec sticker, or price tag directly.' },
  { id: 'contacts', shortLabel: 'Salesman', title: 'Salesman & phone numbers', hint: 'Pick a salesman from this shop or enter a new salesman name and number.' },
  { id: 'extras', shortLabel: 'More', title: 'Availability, warranty & notes', hint: 'Optional stock status, warranty, OS, bundle extras, and notes.' },
];

function createBlankContactRow() {
  return {
    id: generateId(),
    salesmanName: '',
    number: '',
    label: 'Salesman',
    isWhatsApp: true,
  };
}

function cloneContacts(contacts = []) {
  const cleaned = (contacts || [])
    .filter((p) => (p.number || '').trim() || (p.salesmanName || '').trim())
    .map((p) => ({
      id: generateId(),
      salesmanName: p.salesmanName || '',
      number: p.number || '',
      label: p.label || 'Salesman',
      isWhatsApp: p.isWhatsApp ?? true,
    }));
  return cleaned.length > 0 ? cleaned : [createBlankContactRow()];
}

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
  preselectedPhones = [],
  shops,
  allLaptops,
  defaultCurrency,
  onSaveShop,
  onSaveLaptop,
  onSavedAnother,
  onClose,
}) {
  const isEditing = Boolean(initialLaptop?.id);

  const [draft, setDraft] = useState(() => createEmptyLaptopDraft(preselectedShopId, defaultCurrency));
  const [stepIndex, setStepIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState('next');
  const [viewMode, setViewMode] = useState('wizard'); // 'wizard' | 'overview'

  const [creatingShopInline, setCreatingShopInline] = useState(false);
  const [inlineShopName, setInlineShopName] = useState('');
  const [inlineShopLocation, setInlineShopLocation] = useState('');
  const [inlineShopSalesman, setInlineShopSalesman] = useState('');
  const [inlineShopPhone, setInlineShopPhone] = useState('');

  const [pendingPhotos, setPendingPhotos] = useState([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState([]);
  const [updatedCaptions, setUpdatedCaptions] = useState({});
  const [coverPhotoId, setCoverPhotoId] = useState('');
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [showCustomBrand, setShowCustomBrand] = useState(false);

  const autoAdvanceTimerRef = useRef(null);
  const railPillRefs = useRef([]);
  const stageRef = useRef(null);
  const swipeStartRef = useRef(null);

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAutoAdvance();
  }, [clearAutoAdvance]);

  useEffect(() => {
    if (!open) {
      clearAutoAdvance();
      return;
    }
    if (initialLaptop) {
      setDraft({
        ...createEmptyLaptopDraft(initialLaptop.shopId, defaultCurrency),
        ...initialLaptop,
        price: initialLaptop.price ?? '',
        specs: {
          ...createEmptyLaptopDraft().specs,
          ...(initialLaptop.specs || {}),
        },
        phones: cloneContacts(initialLaptop.phones || []),
        extras: [...(initialLaptop.extras || [])],
        photoIds: [...(initialLaptop.photoIds || [])],
      });
      setCoverPhotoId(initialLaptop.photoIds?.[0] || '');
      setCreatingShopInline(false);
      setViewMode('overview');
      setStepIndex(0);
      setShowCustomBrand(Boolean(initialLaptop.brand) && !BRANDS.includes(initialLaptop.brand));
    } else {
      const targetShopId = preselectedShopId || '';
      setDraft({
        ...createEmptyLaptopDraft(targetShopId, defaultCurrency),
        phones: cloneContacts(preselectedPhones),
      });
      setCoverPhotoId('');
      setCreatingShopInline(false);
      setViewMode('wizard');
      setStepIndex(preselectedShopId ? 1 : 0);
      setShowCustomBrand(false);
    }
    setSlideDirection('next');
    setInlineShopName('');
    setInlineShopLocation('');
    setInlineShopSalesman('');
    setInlineShopPhone('');
    setPendingPhotos([]);
    setRemovedPhotoIds([]);
    setUpdatedCaptions({});
    setFormError('');
  }, [clearAutoAdvance, defaultCurrency, initialLaptop, open, preselectedPhones, preselectedShopId]);

  useEffect(() => {
    return () => {
      for (const photo of pendingPhotos) {
        if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
      }
    };
  }, [pendingPhotos]);

  useEffect(() => {
    if (!open || viewMode !== 'wizard') return;
    const pill = railPillRefs.current[stepIndex];
    if (pill && typeof pill.scrollIntoView === 'function') {
      pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    if (stageRef.current) {
      stageRef.current.scrollTop = 0;
    }
  }, [open, stepIndex, viewMode]);

  const currentStep = WIZARD_STEPS[stepIndex] || WIZARD_STEPS[0];

  const goToStep = useCallback(
    (targetIndex) => {
      clearAutoAdvance();
      const clamped = Math.max(0, Math.min(WIZARD_STEPS.length - 1, targetIndex));
      setSlideDirection(clamped >= stepIndex ? 'next' : 'prev');
      setStepIndex(clamped);
      setViewMode('wizard');
    },
    [clearAutoAdvance, stepIndex]
  );

  const scheduleAutoAdvance = useCallback(
    (fromIndex) => {
      clearAutoAdvance();
      autoAdvanceTimerRef.current = setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        setSlideDirection('next');
        setStepIndex(Math.min(WIZARD_STEPS.length - 1, fromIndex + 1));
      }, 180);
    },
    [clearAutoAdvance]
  );

  const selectedShop = useMemo(
    () => shops.find((s) => s.id === draft.shopId) || null,
    [draft.shopId, shops]
  );

  const shopSalespeople = useMemo(() => {
    if (!selectedShop || creatingShopInline) return [];
    const shopLaptops = allLaptops.filter((l) => l.shopId === selectedShop.id);
    return getShopSalespeople(selectedShop, shopLaptops);
  }, [allLaptops, creatingShopInline, selectedShop]);

  const selectedContactKeys = useMemo(() => {
    const keys = new Set();
    for (const p of draft.phones || []) {
      const k = getContactMatchKey(p);
      if (k) keys.add(k);
    }
    return keys;
  }, [draft.phones]);

  const activeContactsList = useMemo(
    () =>
      (draft.phones || []).filter(
        (p) => (p.number || '').trim().length > 0 || (p.salesmanName || '').trim().length > 0
      ),
    [draft.phones]
  );

  const remainingExistingIds = useMemo(
    () => (draft.photoIds || []).filter((id) => !removedPhotoIds.includes(id)),
    [draft.photoIds, removedPhotoIds]
  );

  const isStepFilled = useCallback(
    (stepId) => {
      switch (stepId) {
        case 'shop':
          return Boolean(draft.shopId) || (creatingShopInline && Boolean(inlineShopName.trim()));
        case 'brand':
          return Boolean(draft.brand.trim());
        case 'model':
          return Boolean(draft.model.trim() || draft.sku.trim());
        case 'price':
          return draft.price !== '' && draft.price !== null && Number.isFinite(Number(draft.price));
        case 'cpu':
          return Boolean(draft.specs.cpuFamily || draft.specs.cpuModel.trim());
        case 'gpu':
          return Boolean(draft.specs.gpu || draft.specs.gpuVram);
        case 'ram':
          return Boolean(
            draft.specs.ramSize ||
              draft.specs.ramConfig ||
              draft.specs.ramSpeed ||
              draft.specs.ramType
          );
        case 'storage':
          return Boolean(draft.specs.storageSize || draft.specs.storageType);
        case 'display':
          return Boolean(
            draft.specs.screenSize || draft.specs.screenPanel || draft.specs.screenRefresh
          );
        case 'photos':
          return remainingExistingIds.length + pendingPhotos.length > 0;
        case 'contacts':
          return activeContactsList.length > 0;
        case 'extras':
          return Boolean(
            draft.stockStatus ||
              draft.warranty ||
              draft.specs.os ||
              draft.extras.length > 0 ||
              draft.shortlisted ||
              draft.notes.trim()
          );
        default:
          return false;
      }
    },
    [
      activeContactsList.length,
      creatingShopInline,
      draft,
      inlineShopName,
      pendingPhotos.length,
      remainingExistingIds.length,
    ]
  );

  const getStepSummaryText = useCallback(
    (stepId) => {
      switch (stepId) {
        case 'shop':
          if (creatingShopInline && inlineShopName.trim()) return inlineShopName.trim();
          return selectedShop?.name || '';
        case 'brand':
          return draft.brand.trim();
        case 'model':
          return [draft.model.trim(), draft.sku.trim()].filter(Boolean).join(' · ');
        case 'price':
          return draft.price !== '' && draft.price !== null
            ? formatPrice(Number(draft.price), draft.currency)
            : '';
        case 'cpu':
          return [draft.specs.cpuFamily, draft.specs.cpuModel.trim()].filter(Boolean).join(' ');
        case 'gpu':
          return [draft.specs.gpu, draft.specs.gpuVram].filter(Boolean).join(' ');
        case 'ram': {
          const ramBase = [draft.specs.ramSize, draft.specs.ramType].filter(Boolean).join(' ');
          return [ramBase, draft.specs.ramSpeed, draft.specs.ramConfig].filter(Boolean).join(' · ');
        }
        case 'storage':
          return [draft.specs.storageSize, draft.specs.storageType].filter(Boolean).join(' ');
        case 'display':
          return [
            draft.specs.screenSize,
            draft.specs.screenPanel,
            draft.specs.screenRefresh,
          ]
            .filter(Boolean)
            .join(' ');
        case 'photos': {
          const count = remainingExistingIds.length + pendingPhotos.length;
          return count > 0 ? `${count} photo${count === 1 ? '' : 's'}` : '';
        }
        case 'contacts':
          return activeContactsList.length > 0
            ? activeContactsList.map((c) => getContactDisplayName(c)).join(', ')
            : '';
        case 'extras': {
          const stockLabel = STOCK_STATUSES.find((s) => s.id === draft.stockStatus)?.label;
          return [stockLabel, draft.warranty, draft.specs.os, ...draft.extras]
            .filter(Boolean)
            .join(' · ');
        }
        default:
          return '';
      }
    },
    [
      activeContactsList,
      creatingShopInline,
      draft,
      inlineShopName,
      pendingPhotos.length,
      remainingExistingIds.length,
      selectedShop,
    ]
  );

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

  const clearCurrentStep = () => {
    clearAutoAdvance();
    switch (currentStep.id) {
      case 'shop':
        setCreatingShopInline(false);
        setInlineShopName('');
        setInlineShopLocation('');
        setInlineShopSalesman('');
        setInlineShopPhone('');
        setDraft((prev) => ({ ...prev, shopId: '' }));
        break;
      case 'brand':
        setShowCustomBrand(false);
        setDraft((prev) => ({ ...prev, brand: '' }));
        break;
      case 'model':
        setDraft((prev) => ({ ...prev, model: '', sku: '' }));
        break;
      case 'price':
        setDraft((prev) => ({ ...prev, price: '' }));
        break;
      case 'cpu':
        setDraft((prev) => ({
          ...prev,
          specs: { ...prev.specs, cpuFamily: '', cpuModel: '' },
        }));
        break;
      case 'gpu':
        setDraft((prev) => ({
          ...prev,
          specs: { ...prev.specs, gpu: '', gpuVram: '' },
        }));
        break;
      case 'ram':
        setDraft((prev) => ({
          ...prev,
          specs: {
            ...prev.specs,
            ramSize: '',
            ramConfig: '',
            ramSpeed: '',
            ramType: '',
          },
        }));
        break;
      case 'storage':
        setDraft((prev) => ({
          ...prev,
          specs: { ...prev.specs, storageSize: '', storageType: '' },
        }));
        break;
      case 'display':
        setDraft((prev) => ({
          ...prev,
          specs: {
            ...prev.specs,
            screenSize: '',
            screenPanel: '',
            screenRefresh: '',
          },
        }));
        break;
      case 'photos':
        for (const p of pendingPhotos) {
          if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
        }
        setPendingPhotos([]);
        setRemovedPhotoIds([...(draft.photoIds || [])]);
        setCoverPhotoId('');
        break;
      case 'contacts':
        setDraft((prev) => ({ ...prev, phones: [createBlankContactRow()] }));
        break;
      case 'extras':
        setDraft((prev) => ({
          ...prev,
          stockStatus: '',
          warranty: '',
          extras: [],
          shortlisted: false,
          notes: '',
          specs: { ...prev.specs, os: '' },
        }));
        break;
      default:
        break;
    }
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

  const toggleShopSalesperson = (sp) => {
    const targetKey = getContactMatchKey(sp);
    if (!targetKey) return;

    setDraft((prev) => {
      const exists = (prev.phones || []).some((p) => getContactMatchKey(p) === targetKey);
      if (exists) {
        const filtered = (prev.phones || []).filter((p) => getContactMatchKey(p) !== targetKey);
        return {
          ...prev,
          phones: filtered.length > 0 ? filtered : [createBlankContactRow()],
        };
      }

      const isSingleBlank =
        prev.phones.length === 1 &&
        !prev.phones[0].number.trim() &&
        !prev.phones[0].salesmanName.trim();

      const copied = {
        id: generateId(),
        salesmanName: sp.salesmanName || '',
        number: sp.number || '',
        label: sp.label || 'Salesman',
        isWhatsApp: sp.isWhatsApp ?? true,
      };

      return {
        ...prev,
        phones: isSingleBlank ? [copied] : [...prev.phones, copied],
      };
    });
  };

  const addPhoneRow = (prefill = null) => {
    setDraft((prev) => {
      const isSingleBlank =
        prefill &&
        prev.phones.length === 1 &&
        !prev.phones[0].number.trim() &&
        !prev.phones[0].salesmanName.trim();

      const newRow = {
        id: generateId(),
        salesmanName: prefill?.salesmanName || '',
        number: prefill?.number || '',
        label: prefill?.label || 'Salesman',
        isWhatsApp: prefill?.isWhatsApp ?? true,
      };

      return {
        ...prev,
        phones: isSingleBlank ? [newRow] : [...prev.phones, newRow],
      };
    });
  };

  const updatePhoneRow = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      phones: prev.phones.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const removePhoneRow = (id) => {
    setDraft((prev) => {
      const remaining = prev.phones.filter((p) => p.id !== id);
      return {
        ...prev,
        phones: remaining.length > 0 ? remaining : [createBlankContactRow()],
      };
    });
  };

  const handleTouchStart = (e) => {
    if (viewMode !== 'wizard') return;
    const target = e.target;
    if (
      target.closest('input, textarea, select, .wizard-step-rail, .chip-scroll-row, .photo-preview-strip')
    ) {
      swipeStartRef.current = null;
      return;
    }
    const touch = e.touches?.[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || viewMode !== 'wizard') return;
    const touch = e.changedTouches?.[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0 && stepIndex < WIZARD_STEPS.length - 1) {
        goToStep(stepIndex + 1);
      } else if (dx > 0 && stepIndex > 0) {
        goToStep(stepIndex - 1);
      }
    }
  };

  const persistLaptop = async ({ resetForAnother = false } = {}) => {
    clearAutoAdvance();
    setFormError('');

    const hasAnyContent = WIZARD_STEPS.some((s) => isStepFilled(s.id));
    if (!hasAnyContent) {
      setFormError('Fill in at least one detail (shop, brand, model, price, photo, or salesman) before saving.');
      return;
    }

    if (creatingShopInline && !inlineShopName.trim()) {
      setFormError('Enter the new shop name or tap Skip / choose an existing shop.');
      goToStep(0);
      return;
    }

    setSaving(true);
    try {
      let cleanPhones = (draft.phones || [])
        .map((p) => ({
          id: p.id || generateId(),
          salesmanName: (p.salesmanName || '').trim(),
          number: (p.number || '').trim(),
          label: (p.label || '').trim() || 'Salesman',
          isWhatsApp: Boolean(p.isWhatsApp),
        }))
        .filter((p) => p.number.length > 0 || p.salesmanName.length > 0);

      let finalShopId = draft.shopId || '';
      let shopDisplayName = selectedShop?.name || '';

      if (creatingShopInline && inlineShopName.trim()) {
        const inlineContact =
          inlineShopPhone.trim() || inlineShopSalesman.trim()
            ? {
                id: generateId(),
                salesmanName: inlineShopSalesman.trim(),
                number: inlineShopPhone.trim(),
                label: 'Salesman',
                isWhatsApp: true,
              }
            : null;

        const createdShop = await onSaveShop({
          name: inlineShopName.trim(),
          location: inlineShopLocation.trim(),
          phones: inlineContact ? [inlineContact] : [],
          notes: '',
        });
        finalShopId = createdShop.id;
        shopDisplayName = createdShop.name;

        // Carry inline shop salesman onto this laptop automatically if user hasn't entered another contact
        if (inlineContact && cleanPhones.length === 0) {
          cleanPhones = [{ ...inlineContact, id: generateId() }];
        }
      }

      const parsedPrice =
        draft.price === '' || draft.price === null ? null : Number(draft.price);

      const saved = await onSaveLaptop(
        {
          ...draft,
          shopId: finalShopId,
          brand: draft.brand.trim(),
          model: draft.model.trim(),
          sku: draft.sku.trim(),
          price: Number.isFinite(parsedPrice) ? parsedPrice : null,
          phones: cleanPhones,
          coverPhotoId,
        },
        {
          pendingPhotos,
          removedPhotoIds,
          updatedCaptions,
        },
        { silentToast: resetForAnother }
      );

      if (resetForAnother) {
        for (const p of pendingPhotos) {
          if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
        }
        setDraft({
          ...createEmptyLaptopDraft(finalShopId, saved.currency || defaultCurrency),
          phones: cloneContacts(cleanPhones),
        });
        setCreatingShopInline(false);
        setInlineShopName('');
        setInlineShopLocation('');
        setInlineShopSalesman('');
        setInlineShopPhone('');
        setPendingPhotos([]);
        setRemovedPhotoIds([]);
        setUpdatedCaptions({});
        setCoverPhotoId('');
        setShowCustomBrand(false);
        setSlideDirection('next');
        setViewMode('wizard');
        setStepIndex(1);
        onSavedAnother?.(saved, shopDisplayName);
      } else {
        onClose();
      }
    } catch (err) {
      setFormError(err?.message || 'Failed to save laptop.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await persistLaptop({ resetForAnother: false });
  };

  const currentFilled = isStepFilled(currentStep.id);
  const progressPct = ((stepIndex + 1) / WIZARD_STEPS.length) * 100;
  const seriesOptions = MODEL_SERIES_BY_BRAND[draft.brand] || [];
  const activeShopLabel =
    (creatingShopInline && inlineShopName.trim()) || selectedShop?.name || '';
  const showContextBar =
    viewMode === 'wizard' && (Boolean(activeShopLabel) || activeContactsList.length > 0);

  const renderStepContent = () => {
    switch (currentStep.id) {
      case 'shop':
        return (
          <div className="wizard-step-fields">
            {shops.length > 0 && (
              <div className="wizard-preset-grid" role="group" aria-label="Select shop">
                {shops.map((shop) => {
                  const selected = !creatingShopInline && draft.shopId === shop.id;
                  return (
                    <button
                      key={shop.id}
                      type="button"
                      className={`wizard-preset-tile ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => {
                        setCreatingShopInline(false);
                        if (selected) {
                          clearAutoAdvance();
                          setDraft((prev) => ({ ...prev, shopId: '' }));
                        } else {
                          setDraft((prev) => ({ ...prev, shopId: shop.id }));
                          scheduleAutoAdvance(0);
                        }
                      }}
                    >
                      <span className="wizard-preset-main">
                        <ShopIcon size={15} />
                        <span>{shop.name}</span>
                      </span>
                      {shop.location && (
                        <span className="wizard-preset-sub">{shop.location}</span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={`wizard-preset-tile ${creatingShopInline ? 'is-selected' : ''}`}
                  aria-pressed={creatingShopInline}
                  onClick={() => {
                    clearAutoAdvance();
                    setCreatingShopInline((prev) => !prev);
                    setDraft((prev) => ({ ...prev, shopId: '' }));
                  }}
                >
                  <span className="wizard-preset-main">
                    <PlusIcon size={15} />
                    <span>Add New Shop</span>
                  </span>
                </button>
              </div>
            )}

            {(creatingShopInline || shops.length === 0) && (
              <div className="inline-new-shop-box">
                {shops.length === 0 && (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-secondary)' }}>
                    No shops saved yet. Enter the store name below, or tap <strong>Don&apos;t know / Skip</strong>.
                  </p>
                )}
                <label className="field-group">
                  <span className="field-label">Shop Name</span>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g. Apex Tech Hub"
                    value={inlineShopName}
                    onChange={(e) => {
                      setCreatingShopInline(true);
                      setInlineShopName(e.target.value);
                    }}
                  />
                </label>
                <label className="field-group">
                  <span className="field-label">Mall / Floor / Unit (optional)</span>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g. Floor 2, Unit B14"
                    value={inlineShopLocation}
                    onChange={(e) => setInlineShopLocation(e.target.value)}
                  />
                </label>
                <div className="field-row-2">
                  <label className="field-group">
                    <span className="field-label">Salesman Name (optional)</span>
                    <input
                      type="text"
                      className="text-input"
                      placeholder="e.g. Karim"
                      value={inlineShopSalesman}
                      onChange={(e) => setInlineShopSalesman(e.target.value)}
                    />
                  </label>
                  <label className="field-group">
                    <span className="field-label">Shop Phone (optional)</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      className="text-input"
                      placeholder="+20 100..."
                      value={inlineShopPhone}
                      onChange={(e) => setInlineShopPhone(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        );

      case 'brand': {
        const isCustomActive = Boolean(draft.brand) && !BRANDS.includes(draft.brand);
        return (
          <div className="wizard-step-fields">
            <div className="wizard-preset-grid" role="group" aria-label="Brand">
              {BRANDS.map((brand) => {
                const selected = draft.brand === brand;
                return (
                  <button
                    key={brand}
                    type="button"
                    className={`wizard-preset-tile ${selected ? 'is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => {
                      setShowCustomBrand(false);
                      if (selected) {
                        clearAutoAdvance();
                        setDraft((prev) => ({ ...prev, brand: '' }));
                      } else {
                        setDraft((prev) => ({ ...prev, brand }));
                        scheduleAutoAdvance(1);
                      }
                    }}
                  >
                    <span className="wizard-preset-main">
                      {selected && <CheckIcon size={15} />}
                      <span>{brand}</span>
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                className={`wizard-preset-tile ${showCustomBrand || isCustomActive ? 'is-selected' : ''}`}
                aria-pressed={showCustomBrand || isCustomActive}
                onClick={() => {
                  clearAutoAdvance();
                  setShowCustomBrand((prev) => !prev);
                }}
              >
                <span className="wizard-preset-main">
                  <PlusIcon size={15} />
                  <span>{isCustomActive ? draft.brand : 'Custom'}</span>
                </span>
              </button>
            </div>

            {(showCustomBrand || isCustomActive) && (
              <input
                type="text"
                className="text-input"
                placeholder="Enter custom brand (e.g. Framework)"
                value={draft.brand}
                onChange={(e) => setDraft((prev) => ({ ...prev, brand: e.target.value }))}
              />
            )}
          </div>
        );
      }

      case 'model':
        return (
          <div className="wizard-step-fields">
            {seriesOptions.length > 0 && (
              <div className="field-group">
                <span className="field-label">{draft.brand} Series Presets</span>
                <div className="chip-grid" role="group" aria-label="Model series presets">
                  {seriesOptions.map((series) => {
                    const selected = draft.model === series || draft.model.startsWith(`${series} `);
                    return (
                      <button
                        key={series}
                        type="button"
                        className={`spec-chip ${selected ? 'is-selected' : ''}`}
                        aria-pressed={selected}
                        onClick={() => {
                          setDraft((prev) => ({
                            ...prev,
                            model: prev.model === series ? '' : series,
                          }));
                        }}
                      >
                        {selected && <CheckIcon size={14} />}
                        <span>{series}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="field-group">
              <span className="field-label">Model Name</span>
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
        );

      case 'price':
        return (
          <div className="wizard-step-fields">
            <label className="field-group">
              <span className="field-label">Quoted Price ({draft.currency})</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                className="text-input tabular wizard-price-input"
                placeholder="0"
                value={draft.price}
                onChange={(e) => setDraft((prev) => ({ ...prev, price: e.target.value }))}
              />
            </label>

            <div className="field-group">
              <span className="field-label">Currency</span>
              <div className="chip-grid" role="group" aria-label="Currency">
                {CURRENCIES.map((c) => {
                  const selected = draft.currency === c.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      className={`spec-chip ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => setDraft((prev) => ({ ...prev, currency: c.code }))}
                    >
                      {selected && <CheckIcon size={14} />}
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'cpu':
        return (
          <div className="wizard-step-fields">
            <ChipSelect
              label="CPU Family"
              options={CPU_FAMILIES}
              value={draft.specs.cpuFamily}
              onChange={(val) => updateSpec('cpuFamily', val)}
              customPlaceholder="e.g. Ryzen AI 7 350"
            />

            <label className="field-group">
              <span className="field-label">Exact CPU Model (optional)</span>
              <input
                type="text"
                className="text-input"
                placeholder="e.g. 14650HX, 155H, 8845HS"
                value={draft.specs.cpuModel}
                onChange={(e) => updateSpec('cpuModel', e.target.value)}
              />
            </label>
          </div>
        );

      case 'gpu':
        return (
          <div className="wizard-step-fields">
            <ChipSelect
              label="Graphics Card"
              options={GPUS}
              value={draft.specs.gpu}
              onChange={(val) => {
                setDraft((prev) => ({
                  ...prev,
                  specs: {
                    ...prev.specs,
                    gpu: val,
                    gpuVram: !val || val === 'Integrated' ? '' : prev.specs.gpuVram,
                  },
                }));
              }}
              customPlaceholder="e.g. RTX 4080"
            />

            {draft.specs.gpu && draft.specs.gpu !== 'Integrated' && (
              <ChipSelect
                label="GPU VRAM (optional)"
                options={GPU_VRAMS}
                value={draft.specs.gpuVram}
                onChange={(val) => updateSpec('gpuVram', val)}
                customPlaceholder="e.g. 12GB"
              />
            )}
          </div>
        );

      case 'ram':
        return (
          <div className="wizard-step-fields">
            <ChipSelect
              label="RAM Capacity"
              options={RAM_SIZES}
              value={draft.specs.ramSize}
              onChange={(val) => updateSpec('ramSize', val)}
              customPlaceholder="e.g. 48GB"
            />

            <ChipSelect
              label="RAM Slot Config (optional)"
              options={RAM_CONFIGS}
              value={draft.specs.ramConfig}
              onChange={(val) => updateSpec('ramConfig', val)}
              customPlaceholder="e.g. 2×16GB, LPCAMM2"
            />

            <ChipSelect
              label="RAM Speed (optional)"
              options={RAM_SPEEDS}
              value={draft.specs.ramSpeed}
              onChange={(val) => updateSpec('ramSpeed', val)}
              customPlaceholder="e.g. 6000 MHz"
            />

            <ChipSelect
              label="RAM Type (optional)"
              options={RAM_TYPES}
              value={draft.specs.ramType}
              onChange={(val) => updateSpec('ramType', val)}
              customPlaceholder="e.g. DDR5X"
            />
          </div>
        );

      case 'storage':
        return (
          <div className="wizard-step-fields">
            <ChipSelect
              label="SSD Capacity"
              options={STORAGE_SIZES}
              value={draft.specs.storageSize}
              onChange={(val) => updateSpec('storageSize', val)}
              customPlaceholder="e.g. 1.5TB"
            />

            <ChipSelect
              label="Storage Type (optional)"
              options={STORAGE_TYPES}
              value={draft.specs.storageType}
              onChange={(val) => updateSpec('storageType', val)}
              customPlaceholder="e.g. Gen5 NVMe"
            />
          </div>
        );

      case 'display':
        return (
          <div className="wizard-step-fields">
            <ChipSelect
              label="Screen Size (optional)"
              options={SCREEN_SIZES}
              value={draft.specs.screenSize}
              onChange={(val) => updateSpec('screenSize', val)}
              customPlaceholder='e.g. 14.5"'
            />

            <ChipSelect
              label="Panel Type (optional)"
              options={SCREEN_PANELS}
              value={draft.specs.screenPanel}
              onChange={(val) => updateSpec('screenPanel', val)}
              customPlaceholder="e.g. AMOLED 2.8K"
            />

            <ChipSelect
              label="Refresh Rate (optional)"
              options={SCREEN_REFRESH}
              value={draft.specs.screenRefresh}
              onChange={(val) => updateSpec('screenRefresh', val)}
              customPlaceholder="e.g. 300Hz"
            />
          </div>
        );

      case 'photos':
        return (
          <div className="wizard-step-fields">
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
        );

      case 'contacts':
        return (
          <div className="wizard-step-fields">
            {shopSalespeople.length > 0 && (
              <div className="field-group">
                <span className="field-label">Salespeople at {selectedShop?.name}:</span>
                <div className="wizard-preset-grid" role="group" aria-label="Salespeople at shop">
                  {shopSalespeople.map((sp) => {
                    const key = getContactMatchKey(sp);
                    const selected = selectedContactKeys.has(key);
                    const subParts = [
                      sp.number,
                      sp.laptopCount > 0
                        ? `${sp.laptopCount} laptop${sp.laptopCount === 1 ? '' : 's'}`
                        : sp.label,
                    ].filter(Boolean);
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`wizard-preset-tile ${selected ? 'is-selected' : ''}`}
                        aria-pressed={selected}
                        onClick={() => toggleShopSalesperson(sp)}
                      >
                        <span className="wizard-preset-main">
                          {selected && <CheckIcon size={14} />}
                          <span>{getContactDisplayName(sp)}</span>
                        </span>
                        {subParts.length > 0 && (
                          <span className="wizard-preset-sub tabular">{subParts.join(' · ')}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {draft.phones.map((phone) => (
              <div key={phone.id} className="phone-row-editor">
                <div className="phone-row-inputs">
                  <label className="field-group">
                    <span className="field-label">Salesman Name</span>
                    <input
                      type="text"
                      className="text-input"
                      placeholder="e.g. Karim, Ahmed"
                      value={phone.salesmanName || ''}
                      onChange={(e) =>
                        updatePhoneRow(phone.id, { salesmanName: e.target.value })
                      }
                    />
                  </label>
                  <label className="field-group">
                    <span className="field-label">Phone Number</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      className="text-input"
                      placeholder="+20 100..."
                      value={phone.number || ''}
                      onChange={(e) => updatePhoneRow(phone.id, { number: e.target.value })}
                    />
                  </label>
                </div>

                <div className="chip-grid" role="group" aria-label="Contact role">
                  {PHONE_LABELS.slice(0, 4).map((role) => {
                    const selected = phone.label === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        className={`spec-chip ${selected ? 'is-selected' : ''}`}
                        aria-pressed={selected}
                        onClick={() =>
                          updatePhoneRow(phone.id, { label: selected ? '' : role })
                        }
                      >
                        {selected && <CheckIcon size={13} />}
                        <span>{role}</span>
                      </button>
                    );
                  })}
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
            ))}

            <button
              type="button"
              className="btn btn-secondary"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => addPhoneRow()}
            >
              <PlusIcon size={16} />
              <span>
                {selectedShop ? 'New Salesman at this Shop' : 'Add Another Contact'}
              </span>
            </button>
          </div>
        );

      case 'extras':
        return (
          <div className="wizard-step-fields">
            <div className="field-group">
              <span className="field-label">Availability (optional)</span>
              <div className="chip-grid" role="group" aria-label="Availability">
                {STOCK_STATUSES.map((status) => {
                  const selected = draft.stockStatus === status.id;
                  return (
                    <button
                      key={status.id}
                      type="button"
                      className={`spec-chip ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          stockStatus: selected ? '' : status.id,
                        }))
                      }
                    >
                      {selected && <CheckIcon size={14} />}
                      <span>{status.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <ChipSelect
              label="Warranty (optional)"
              options={WARRANTY_OPTIONS}
              value={draft.warranty}
              onChange={(val) => setDraft((prev) => ({ ...prev, warranty: val }))}
              customPlaceholder="e.g. 3 Yr ProSupport"
            />

            <ChipSelect
              label="Operating System (optional)"
              options={OS_OPTIONS}
              value={draft.specs.os}
              onChange={(val) => updateSpec('os', val)}
              customPlaceholder="e.g. Ubuntu"
            />

            <div className="field-group">
              <span className="field-label">Box &amp; Bundle Extras (optional)</span>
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
              <span className="field-label">Notes (optional)</span>
              <textarea
                className="textarea-input"
                placeholder="Promotions, installment terms, keyboard layout, screen impressions..."
                value={draft.notes}
                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </label>
          </div>
        );

      default:
        return null;
    }
  };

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
      <form className="modal-sheet wizard-sheet" onSubmit={handleSubmit}>
        <div className="modal-header">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <div className="wizard-header-center">
            <h2 id="laptop-form-title" className="modal-title">
              {isEditing ? 'Edit Laptop' : 'Log Laptop'}
            </h2>
            <span className="wizard-step-meta tabular">
              {viewMode === 'overview'
                ? 'All Properties'
                : `${currentStep.shortLabel} · ${stepIndex + 1} / ${WIZARD_STEPS.length}`}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                clearAutoAdvance();
                setViewMode((prev) => (prev === 'wizard' ? 'overview' : 'wizard'));
              }}
            >
              {viewMode === 'wizard' ? 'All' : 'Steps'}
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving || processingPhotos}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>

        {viewMode === 'wizard' && (
          <>
            <div className="wizard-progress-track" aria-hidden="true">
              <div className="wizard-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>

            <div className="wizard-step-rail" role="tablist" aria-label="Logging steps">
              {WIZARD_STEPS.map((step, idx) => {
                const active = idx === stepIndex;
                const filled = isStepFilled(step.id);
                return (
                  <button
                    key={step.id}
                    ref={(el) => {
                      railPillRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`wizard-step-pill ${active ? 'is-active' : ''} ${filled ? 'is-filled' : ''}`}
                    onClick={() => goToStep(idx)}
                  >
                    {filled && <CheckIcon size={12} />}
                    <span>{step.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div
          ref={stageRef}
          className="modal-body wizard-stage"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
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

          {showContextBar && (
            <div className="wizard-context-bar">
              {activeShopLabel && (
                <button
                  type="button"
                  className="wizard-context-chip"
                  onClick={() => goToStep(0)}
                >
                  <ShopIcon size={13} />
                  <span>{activeShopLabel}</span>
                </button>
              )}
              {activeContactsList.length > 0 && (
                <button
                  type="button"
                  className="wizard-context-chip"
                  onClick={() => goToStep(10)}
                >
                  <span>
                    Salesman: {activeContactsList.map((c) => getContactDisplayName(c)).join(', ')}
                  </span>
                </button>
              )}
            </div>
          )}

          {viewMode === 'overview' ? (
            <div className="wizard-overview-list">
              {WIZARD_STEPS.map((step, idx) => {
                const summary = getStepSummaryText(step.id);
                return (
                  <button
                    key={step.id}
                    type="button"
                    className="wizard-overview-row"
                    onClick={() => goToStep(idx)}
                  >
                    <span className="wizard-overview-label">{step.shortLabel}</span>
                    <span className={`wizard-overview-val ${summary ? '' : 'is-unset'}`}>
                      {summary || 'Not set'}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              key={currentStep.id}
              className={`wizard-stage-inner ${
                slideDirection === 'next' ? 'wizard-slide-next' : 'wizard-slide-prev'
              }`}
            >
              <div className="wizard-prompt-head">
                <div>
                  <h3 className="wizard-prompt-title">{currentStep.title}</h3>
                  <p className="wizard-prompt-hint">{currentStep.hint}</p>
                </div>
                {currentFilled && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm wizard-clear-btn"
                    onClick={clearCurrentStep}
                  >
                    Clear
                  </button>
                )}
              </div>

              {renderStepContent()}
            </div>
          )}
        </div>

        <div className="modal-footer wizard-footer" style={{ flexWrap: 'wrap' }}>
          {viewMode === 'overview' ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => goToStep(0)}
              >
                Step-by-Step
              </button>
              {!isEditing && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={saving || processingPhotos}
                  onClick={() => persistLaptop({ resetForAnother: true })}
                >
                  Save &amp; Log Another
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={saving || processingPhotos}
              >
                {saving ? 'Saving...' : isEditing ? 'Update Laptop' : 'Save Laptop'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={stepIndex === 0 || saving}
                onClick={() => goToStep(stepIndex - 1)}
              >
                <ArrowLeftIcon size={16} />
                <span>Back</span>
              </button>

              {stepIndex < WIZARD_STEPS.length - 1 ? (
                <button
                  type="button"
                  className={`btn ${currentFilled ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => goToStep(stepIndex + 1)}
                >
                  {currentFilled ? 'Next' : "Don't know / Skip"}
                </button>
              ) : (
                <>
                  {!isEditing && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={saving || processingPhotos}
                      onClick={() => persistLaptop({ resetForAnother: true })}
                    >
                      Save &amp; Log Another
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={saving || processingPhotos}
                  >
                    {saving ? 'Saving...' : isEditing ? 'Update Laptop' : 'Save Laptop'}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </form>
    </div>
  );
}
