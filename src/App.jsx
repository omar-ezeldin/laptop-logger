import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackupIcon,
  CompareIcon,
  LaptopIcon,
  PlusIcon,
  ShopIcon,
} from './components/Icons.jsx';
import { LaptopListView } from './components/LaptopListView.jsx';
import { ShopsView } from './components/ShopsView.jsx';
import { ShopDetailView } from './components/ShopDetailView.jsx';
import { CompareView } from './components/CompareView.jsx';
import { BackupView } from './components/BackupView.jsx';
import { LaptopFormModal } from './components/LaptopFormModal.jsx';
import { LaptopDetailModal } from './components/LaptopDetailModal.jsx';
import { ShopFormModal } from './components/ShopFormModal.jsx';
import { PhotoLightbox } from './components/PhotoLightbox.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { useAppData } from './hooks/useAppData.js';

const VALID_TABS = new Set(['laptops', 'shops', 'compare', 'backup']);

function readTabFromHash() {
  const raw = (window.location.hash || '').replace(/^#/, '');
  return VALID_TABS.has(raw) ? raw : 'laptops';
}

export function App() {
  const {
    shops,
    laptops,
    loading,
    error,
    defaultCurrency,
    storageStats,
    setDefaultCurrency,
    createOrUpdateShop,
    removeShop,
    createOrUpdateLaptop,
    duplicateLaptop,
    toggleShortlist,
    removeLaptop,
    loadDemoData,
    importBackup,
    resetAllData,
  } = useAppData();

  const [activeTab, setActiveTab] = useState(readTabFromHash);
  const [selectedShopId, setSelectedShopId] = useState('');
  const [compareIds, setCompareIds] = useState([]);

  const [laptopFormState, setLaptopFormState] = useState({
    open: false,
    laptop: null,
    preselectedShopId: '',
    preselectedPhones: [],
  });
  const [detailLaptopId, setDetailLaptopId] = useState('');
  const [shopFormState, setShopFormState] = useState({
    open: false,
    shop: null,
  });
  const [lightboxState, setLightboxState] = useState({
    photoIds: [],
    index: 0,
  });
  const [confirmState, setConfirmState] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    const onHashChange = () => {
      setActiveTab(readTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const navigateTab = useCallback((tab) => {
    setActiveTab(tab);
    if (tab !== 'shops') {
      setSelectedShopId('');
    }
    if (window.location.hash !== `#${tab}`) {
      window.location.hash = `#${tab}`;
    }
  }, []);

  const notify = useCallback((message) => {
    setToastMessage(message);
  }, []);

  const handleCopyText = useCallback(
    async (text, successMsg = 'Copied to clipboard') => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        }
        notify(successMsg);
      } catch {
        notify('Could not copy automatically');
      }
    },
    [notify]
  );

  // Clean up stale selections if data changes
  useEffect(() => {
    const laptopSet = new Set(laptops.map((l) => l.id));
    setCompareIds((prev) => prev.filter((id) => laptopSet.has(id)));
    if (detailLaptopId && !laptopSet.has(detailLaptopId)) {
      setDetailLaptopId('');
    }
    if (selectedShopId && !shops.some((s) => s.id === selectedShopId)) {
      setSelectedShopId('');
    }
  }, [detailLaptopId, laptops, selectedShopId, shops]);

  const toggleCompare = useCallback(
    (laptopId) => {
      setCompareIds((prev) => {
        if (prev.includes(laptopId)) {
          return prev.filter((id) => id !== laptopId);
        }
        if (prev.length >= 4) {
          notify('You can compare up to 4 laptops at once');
          return prev;
        }
        return [...prev, laptopId];
      });
    },
    [notify]
  );

  const openNewLaptop = useCallback((shopId = '', preselectedPhones = []) => {
    setLaptopFormState({
      open: true,
      laptop: null,
      preselectedShopId: shopId,
      preselectedPhones,
    });
  }, []);

  const openEditLaptop = useCallback((laptop) => {
    setDetailLaptopId('');
    setLaptopFormState({
      open: true,
      laptop,
      preselectedShopId: laptop.shopId || '',
      preselectedPhones: [],
    });
  }, []);

  const openShopDetail = useCallback(
    (shopId) => {
      setSelectedShopId(shopId);
      navigateTab('shops');
    },
    [navigateTab]
  );

  const detailLaptop = useMemo(
    () => laptops.find((l) => l.id === detailLaptopId) || null,
    [detailLaptopId, laptops]
  );

  const detailShop = useMemo(
    () => (detailLaptop ? shops.find((s) => s.id === detailLaptop.shopId) || null : null),
    [detailLaptop, shops]
  );

  const activeShop = useMemo(
    () => shops.find((s) => s.id === selectedShopId) || null,
    [selectedShopId, shops]
  );

  const activeShopLaptops = useMemo(
    () => (activeShop ? laptops.filter((l) => l.shopId === activeShop.id) : []),
    [activeShop, laptops]
  );

  const navItems = [
    { id: 'laptops', label: 'Laptops', icon: LaptopIcon, badge: laptops.length || 0 },
    { id: 'shops', label: 'Shops', icon: ShopIcon, badge: shops.length || 0 },
    { id: 'compare', label: 'Compare', icon: CompareIcon, badge: compareIds.length || 0 },
    { id: 'backup', label: 'Backup', icon: BackupIcon, badge: 0 },
  ];

  return (
    <div className="app-shell">
      {/* Mobile / Tablet Dark Chassis Top Bar */}
      <header className="mobile-topbar">
        <div className="brand-lockup">
          <img src="./favicon.svg" alt="" className="brand-mark" />
          <div className="brand-text">
            <span className="brand-name">SpecLog</span>
            <span className="brand-sub">Laptop Field Logger</span>
          </div>
        </div>
        <div className="topbar-meta">
          <span className="stats-chip">
            {laptops.length} {laptops.length === 1 ? 'laptop' : 'laptops'} · {shops.length}{' '}
            {shops.length === 1 ? 'shop' : 'shops'}
          </span>
        </div>
      </header>

      {/* Desktop Left Navigation Rail */}
      <aside className="desktop-rail" aria-label="Primary navigation">
        <div className="brand-lockup">
          <img src="./favicon.svg" alt="" className="brand-mark" />
          <div className="brand-text">
            <span className="brand-name">SpecLog</span>
            <span className="brand-sub">Laptop Field Logger</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => openNewLaptop(activeShop?.id || '')}
        >
          <PlusIcon size={18} />
          <span>Log Laptop</span>
        </button>

        <nav className="rail-nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`rail-nav-btn ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => navigateTab(item.id)}
              >
                <span className="rail-nav-label">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && <span className="rail-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="rail-footer">
          <span className="tabular">
            {laptops.length} laptops · {shops.length} shops
          </span>
          <span>Offline IndexedDB storage</span>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="main-workspace">
        {error && (
          <div
            role="alert"
            style={{
              marginBottom: 14,
              padding: '12px 14px',
              borderRadius: 12,
              background: 'var(--danger-soft)',
              color: 'var(--danger)',
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="empty-state">
            <h2>Loading local catalog...</h2>
          </div>
        ) : activeTab === 'laptops' ? (
          <LaptopListView
            laptops={laptops}
            shops={shops}
            compareIds={compareIds}
            onOpenNewLaptop={() => openNewLaptop()}
            onOpenDetail={(laptop) => setDetailLaptopId(laptop.id)}
            onOpenShop={openShopDetail}
            onToggleShortlist={toggleShortlist}
            onToggleCompare={toggleCompare}
            onOpenLightbox={(photoIds, index) => setLightboxState({ photoIds, index })}
            onLoadDemo={async () => {
              await loadDemoData();
              notify('Sample shopping trip loaded');
            }}
          />
        ) : activeTab === 'shops' ? (
          activeShop ? (
            <ShopDetailView
              shop={activeShop}
              laptops={activeShopLaptops}
              compareIds={compareIds}
              onBack={() => setSelectedShopId('')}
              onEditShop={(shop) => setShopFormState({ open: true, shop })}
              onDeleteShop={(shop, count) => {
                setConfirmState({
                  title: `Delete ${shop.name}?`,
                  message:
                    count > 0
                      ? `This will also delete all ${count} laptop${count === 1 ? '' : 's'} and their photos logged at ${shop.name}.`
                      : `Remove ${shop.name} from your saved shops?`,
                  confirmLabel: 'Delete Shop',
                  destructive: true,
                  onConfirm: async () => {
                    await removeShop(shop.id, { cascade: true });
                    setSelectedShopId('');
                    setConfirmState(null);
                    notify(`Deleted ${shop.name}`);
                  },
                });
              }}
              onAddLaptopHere={(shopId) => openNewLaptop(shopId)}
              onAddLaptopWithSalesman={(shopId, person) =>
                openNewLaptop(shopId, [
                  {
                    salesmanName: person.salesmanName || '',
                    number: person.number || '',
                    label: person.label || 'Salesman',
                    isWhatsApp: person.isWhatsApp ?? true,
                  },
                ])
              }
              onOpenLaptopDetail={(laptop) => setDetailLaptopId(laptop.id)}
              onToggleShortlist={toggleShortlist}
              onToggleCompare={toggleCompare}
              onOpenLightbox={(photoIds, index) => setLightboxState({ photoIds, index })}
              onCopyText={handleCopyText}
            />
          ) : (
            <ShopsView
              shops={shops}
              laptops={laptops}
              onOpenShopDetail={(shopId) => setSelectedShopId(shopId)}
              onOpenNewShop={() => setShopFormState({ open: true, shop: null })}
              onOpenNewLaptopForShop={(shopId) => openNewLaptop(shopId)}
            />
          )
        ) : activeTab === 'compare' ? (
          <CompareView
            laptops={laptops}
            shops={shops}
            compareIds={compareIds}
            onToggleCompare={toggleCompare}
            onOpenDetail={(laptop) => setDetailLaptopId(laptop.id)}
          />
        ) : (
          <BackupView
            storageStats={storageStats}
            defaultCurrency={defaultCurrency}
            onChangeDefaultCurrency={setDefaultCurrency}
            onImportBackup={importBackup}
            onLoadDemo={async () => {
              await loadDemoData();
              notify('Sample shopping trip added');
            }}
            onRequestClearAll={() => {
              setConfirmState({
                title: 'Clear all local data?',
                message:
                  'This permanently removes every shop, laptop, phone number, and photo from this browser unless you exported a backup.',
                confirmLabel: 'Clear Everything',
                destructive: true,
                onConfirm: async () => {
                  await resetAllData();
                  setConfirmState(null);
                  notify('All local data cleared');
                },
              });
            }}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Floating + Log Laptop CTA */}
      {(activeTab === 'laptops' || activeTab === 'shops') && (
        <button
          type="button"
          className="fab-log-btn"
          onClick={() => openNewLaptop(activeShop?.id || '')}
        >
          <PlusIcon size={20} />
          <span>Log Laptop</span>
        </button>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Bottom navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`bottom-nav-btn ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => navigateTab(item.id)}
            >
              <span className="nav-icon-wrap">
                <Icon size={20} />
                {item.id === 'compare' && item.badge > 0 && (
                  <span className="nav-badge">{item.badge}</span>
                )}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Overlays */}
      <LaptopFormModal
        open={laptopFormState.open}
        initialLaptop={laptopFormState.laptop}
        preselectedShopId={laptopFormState.preselectedShopId}
        preselectedPhones={laptopFormState.preselectedPhones}
        shops={shops}
        allLaptops={laptops}
        defaultCurrency={defaultCurrency}
        onSaveShop={createOrUpdateShop}
        onSaveLaptop={async (payload, photoOps, opts = {}) => {
          const saved = await createOrUpdateLaptop(payload, photoOps);
          if (!opts.silentToast) {
            notify(laptopFormState.laptop ? 'Laptop updated' : 'Laptop logged');
          }
          return saved;
        }}
        onSavedAnother={(_saved, shopName) => {
          notify(
            shopName
              ? `Laptop saved — ready for next laptop at ${shopName}`
              : 'Laptop saved — ready for next laptop'
          );
        }}
        onClose={() =>
          setLaptopFormState({
            open: false,
            laptop: null,
            preselectedShopId: '',
            preselectedPhones: [],
          })
        }
      />

      <LaptopDetailModal
        laptop={detailLaptop}
        shop={detailShop}
        isCompared={detailLaptop ? compareIds.includes(detailLaptop.id) : false}
        onClose={() => setDetailLaptopId('')}
        onEdit={openEditLaptop}
        onDuplicate={async (laptop) => {
          const copy = await duplicateLaptop(laptop);
          setDetailLaptopId('');
          setLaptopFormState({
            open: true,
            laptop: copy,
            preselectedShopId: copy.shopId,
            preselectedPhones: [],
          });
          notify('Duplicated inside same shop — adjust specs & save');
        }}
        onLogAnotherSameSalesman={(laptop) => {
          setDetailLaptopId('');
          openNewLaptop(laptop.shopId || '', laptop.phones || []);
        }}
        onDelete={(laptop) => {
          setConfirmState({
            title: `Delete ${laptop.brand} ${laptop.model}?`,
            message: 'This removes this laptop entry and its attached photos.',
            confirmLabel: 'Delete Laptop',
            destructive: true,
            onConfirm: async () => {
              await removeLaptop(laptop.id);
              setDetailLaptopId('');
              setConfirmState(null);
              notify('Laptop deleted');
            },
          });
        }}
        onToggleShortlist={toggleShortlist}
        onToggleCompare={toggleCompare}
        onOpenShop={openShopDetail}
        onOpenLightbox={(photoIds, index) => setLightboxState({ photoIds, index })}
        onCopyText={handleCopyText}
      />

      <ShopFormModal
        open={shopFormState.open}
        initialShop={shopFormState.shop}
        onSave={async (shopInput) => {
          const saved = await createOrUpdateShop(shopInput);
          notify(shopFormState.shop ? 'Shop updated' : 'Shop added');
          return saved;
        }}
        onClose={() => setShopFormState({ open: false, shop: null })}
      />

      <PhotoLightbox
        photoIds={lightboxState.photoIds}
        activeIndex={lightboxState.index}
        onChangeIndex={(index) => setLightboxState((prev) => ({ ...prev, index }))}
        onClose={() => setLightboxState({ photoIds: [], index: 0 })}
      />

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />

      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
