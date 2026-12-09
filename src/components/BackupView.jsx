import React, { useState } from 'react';
import { BackupIcon, TrashIcon, UploadIcon } from './Icons.jsx';
import { exportBackupJson, parseBackupFile } from '../db/backup.js';
import { formatBytes } from '../utils/formatters.js';
import { CURRENCIES } from '../utils/specPresets.js';

export function BackupView({
  storageStats,
  defaultCurrency,
  onChangeDefaultCurrency,
  onImportBackup,
  onLoadDemo,
  onRequestClearAll,
  onNotify,
}) {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');

  const handleExport = async () => {
    setExporting(true);
    try {
      const json = await exportBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `speclog-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('Full backup downloaded');
    } catch (err) {
      onNotify(err?.message || 'Backup export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleSelectBackupFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');
    try {
      const text = await file.text();
      const preview = parseBackupFile(text);
      setImportPreview(preview);
    } catch (err) {
      setImportPreview(null);
      setImportError(err?.message || 'Unable to parse backup file.');
    }
  };

  const handleRunImport = async (mode) => {
    if (!importPreview) return;
    setImporting(true);
    setImportError('');
    try {
      await onImportBackup(importPreview.data, mode);
      setImportPreview(null);
      onNotify(
        mode === 'replace'
          ? 'Backup restored (replaced previous data)'
          : 'Backup merged into your collection'
      );
    } catch (err) {
      setImportError(err?.message || 'Backup import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <section aria-labelledby="backup-view-heading">
      <div className="view-header">
        <div>
          <h1 id="backup-view-heading" className="view-title">
            Backup &amp; Settings
          </h1>
          <p className="view-subtitle">
            All laptops, shops, phone numbers, and photos are stored offline on this device.
          </p>
        </div>
      </div>

      <div className="backup-stack">
        <div className="backup-card">
          <h2>Local Storage Summary</h2>
          <div className="stats-strip">
            <div className="stat-box">
              <span className="stat-value">{storageStats.laptopCount}</span>
              <span className="stat-label">Laptops</span>
            </div>
            <div className="stat-box">
              <span className="stat-value">{storageStats.shopCount}</span>
              <span className="stat-label">Shops</span>
            </div>
            <div className="stat-box">
              <span className="stat-value">{storageStats.photoCount}</span>
              <span className="stat-label">Photos</span>
            </div>
            <div className="stat-box">
              <span className="stat-value">{formatBytes(storageStats.photoBytes)}</span>
              <span className="stat-label">Photo Storage</span>
            </div>
          </div>
        </div>

        <div className="backup-card">
          <h2>Default Currency</h2>
          <p>Pre-selected automatically whenever you log a new laptop.</p>
          <select
            className="select-input"
            style={{ maxWidth: 260 }}
            value={defaultCurrency}
            onChange={(e) => {
              onChangeDefaultCurrency(e.target.value);
              onNotify(`Default currency set to ${e.target.value}`);
            }}
            aria-label="Default currency"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="backup-card">
          <h2>Export &amp; Import Backup</h2>
          <p>
            Save a single portable JSON file containing all shops, laptop specs, phone numbers, and
            full-resolution photos to move across devices or archive safely.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleExport}
              disabled={exporting}
            >
              <BackupIcon size={17} />
              <span>{exporting ? 'Exporting...' : 'Export Full Backup (.json)'}</span>
            </button>

            <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
              <UploadIcon size={17} />
              <span>Import Backup File</span>
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={handleSelectBackupFile}
              />
            </label>
          </div>

          {importError && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {importError}
            </div>
          )}

          {importPreview && (
            <div className="import-preview-box">
              <strong style={{ fontSize: 14 }}>
                Backup ready: {importPreview.shopCount} shops, {importPreview.laptopCount} laptops,{' '}
                {importPreview.photoCount} photos
              </strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={importing}
                  onClick={() => handleRunImport('merge')}
                >
                  Merge with Existing
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={importing}
                  onClick={() => handleRunImport('replace')}
                >
                  Replace All Data
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={importing}
                  onClick={() => setImportPreview(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="backup-card">
          <h2>Sample Data &amp; Reset</h2>
          <p>Load sample retail shops and laptops to test workflows, or wipe local storage.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onLoadDemo}>
              Load Sample Shopping Trip
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onRequestClearAll}
              disabled={storageStats.laptopCount === 0 && storageStats.shopCount === 0}
            >
              <TrashIcon size={16} />
              <span>Clear All Local Data</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
