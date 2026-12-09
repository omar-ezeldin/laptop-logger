import React, { useEffect, useState } from 'react';
import { PlusIcon, TrashIcon } from './Icons.jsx';
import { generateId } from '../utils/formatters.js';
import { PHONE_LABELS } from '../utils/specPresets.js';

export function ShopFormModal({ open, initialShop, onSave, onClose }) {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [phones, setPhones] = useState([]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initialShop?.name || '');
    setLocation(initialShop?.location || '');
    setPhones(
      (initialShop?.phones || []).map((p) => ({
        id: p.id || generateId(),
        salesmanName: p.salesmanName || '',
        number: p.number || '',
        label: p.label || 'Shop Line',
        isWhatsApp: Boolean(p.isWhatsApp),
      }))
    );
    setNotes(initialShop?.notes || '');
    setError('');
  }, [initialShop, open]);

  if (!open) return null;

  const addPhone = () => {
    setPhones((prev) => [
      ...prev,
      { id: generateId(), salesmanName: '', number: '', label: 'Salesman', isWhatsApp: true },
    ]);
  };

  const updatePhone = (id, patch) => {
    setPhones((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePhone = (id) => {
    setPhones((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Shop name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const cleanPhones = phones
        .map((p) => ({
          id: p.id || generateId(),
          salesmanName: (p.salesmanName || '').trim(),
          number: (p.number || '').trim(),
          label: (p.label || '').trim() || 'Shop Line',
          isWhatsApp: Boolean(p.isWhatsApp),
        }))
        .filter((p) => p.number.length > 0 || p.salesmanName.length > 0);

      await onSave({
        ...(initialShop || {}),
        name: name.trim(),
        location: location.trim(),
        phones: cleanPhones,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save shop.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <form className="modal-sheet" onSubmit={handleSubmit}>
        <div className="modal-header">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <h2 id="shop-form-title" className="modal-title">
            {initialShop?.id ? 'Edit Shop' : 'Add Shop'}
          </h2>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        <div className="modal-body">
          {error && (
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
              {error}
            </div>
          )}

          <div className="form-section">
            <label className="field-group">
              <span className="field-label">Shop Name *</span>
              <input
                type="text"
                className="text-input"
                placeholder="e.g. Apex Tech Hub"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="field-group">
              <span className="field-label">Mall / Address / Unit</span>
              <input
                type="text"
                className="text-input"
                placeholder="e.g. Bostan Mall, Floor 2, Unit B14"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </label>
          </div>

          <div className="form-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 className="form-section-title">Shop Contacts &amp; Salespeople</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addPhone}>
                <PlusIcon size={14} />
                <span>Add Contact</span>
              </button>
            </div>

            {phones.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
                Save salesman names or store phone lines here so you can quick-fill them onto laptops logged at this shop.
              </p>
            ) : (
              phones.map((phone) => (
                <div key={phone.id} className="phone-row-editor">
                  <div className="phone-row-inputs">
                    <input
                      type="text"
                      className="text-input"
                      placeholder="Salesman / Contact name"
                      value={phone.salesmanName || ''}
                      onChange={(e) => updatePhone(phone.id, { salesmanName: e.target.value })}
                    />
                    <input
                      type="tel"
                      inputMode="tel"
                      className="text-input"
                      placeholder="Phone number"
                      value={phone.number}
                      onChange={(e) => updatePhone(phone.id, { number: e.target.value })}
                    />
                  </div>
                  <input
                    type="text"
                    className="text-input"
                    list="shop-phone-labels"
                    placeholder="Role label (e.g. Salesman, Shop Desk)"
                    value={phone.label}
                    onChange={(e) => updatePhone(phone.id, { label: e.target.value })}
                  />
                  <div className="phone-row-controls">
                    <label className="checkbox-pill">
                      <input
                        type="checkbox"
                        checked={Boolean(phone.isWhatsApp)}
                        onChange={(e) => updatePhone(phone.id, { isWhatsApp: e.target.checked })}
                      />
                      <span>Has WhatsApp</span>
                    </label>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => removePhone(phone.id)}
                    >
                      <TrashIcon size={14} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))
            )}

            <datalist id="shop-phone-labels">
              {PHONE_LABELS.map((lbl) => (
                <option key={lbl} value={lbl} />
              ))}
            </datalist>
          </div>

          <div className="form-section">
            <label className="field-group">
              <span className="field-label">Shop Notes</span>
              <textarea
                className="textarea-input"
                placeholder="Authorized brands, installment policies, return terms..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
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
          <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
            {saving ? 'Saving...' : initialShop?.id ? 'Update Shop' : 'Save Shop'}
          </button>
        </div>
      </form>
    </div>
  );
}
