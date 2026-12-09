import React, { useMemo, useState } from 'react';
import {
  CloseIcon,
  FilterIcon,
  LaptopIcon,
  PlusIcon,
  SearchIcon,
} from './Icons.jsx';
import { LaptopCard } from './LaptopCard.jsx';
import { parseRamGb } from '../utils/formatters.js';

export function LaptopListView({
  laptops,
  shops,
  compareIds,
  onOpenNewLaptop,
  onOpenDetail,
  onOpenShop,
  onToggleShortlist,
  onToggleCompare,
  onOpenLightbox,
  onLoadDemo,
}) {
  const [search, setSearch] = useState('');
  const [quickFilter, setQuickFilter] = useState('all'); // 'all' | 'shortlist' | 'in_stock' | 'shop:<id>'
  const [sortBy, setSortBy] = useState('newest');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [brandFilter, setBrandFilter] = useState('');
  const [minRamFilter, setMinRamFilter] = useState('');
  const [gpuFilter, setGpuFilter] = useState('');

  const shopMap = useMemo(() => {
    const map = new Map();
    for (const shop of shops) {
      map.set(shop.id, shop);
    }
    return map;
  }, [shops]);

  const shopCounts = useMemo(() => {
    const counts = new Map();
    for (const laptop of laptops) {
      counts.set(laptop.shopId, (counts.get(laptop.shopId) || 0) + 1);
    }
    return counts;
  }, [laptops]);

  const availableBrands = useMemo(
    () => Array.from(new Set(laptops.map((l) => l.brand).filter(Boolean))).sort(),
    [laptops]
  );

  const availableGpus = useMemo(
    () => Array.from(new Set(laptops.map((l) => l.specs?.gpu).filter(Boolean))).sort(),
    [laptops]
  );

  const filteredLaptops = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = laptops.filter((laptop) => {
      const shop = shopMap.get(laptop.shopId);

      if (quickFilter === 'shortlist' && !laptop.shortlisted) return false;
      if (quickFilter === 'in_stock' && laptop.stockStatus !== 'in_stock') return false;
      if (quickFilter.startsWith('shop:')) {
        const targetShopId = quickFilter.slice(5);
        if (laptop.shopId !== targetShopId) return false;
      }

      if (brandFilter && laptop.brand !== brandFilter) return false;
      if (gpuFilter && laptop.specs?.gpu !== gpuFilter) return false;
      if (minRamFilter) {
        const ram = parseRamGb(laptop.specs?.ramSize);
        if (ram < Number(minRamFilter)) return false;
      }

      if (query) {
        const haystack = [
          laptop.brand,
          laptop.model,
          laptop.sku,
          laptop.warranty,
          laptop.notes,
          shop?.name,
          shop?.location,
          laptop.specs?.cpuFamily,
          laptop.specs?.cpuModel,
          laptop.specs?.gpu,
          laptop.specs?.ramSize,
          laptop.specs?.ramType,
          laptop.specs?.ramConfig,
          laptop.specs?.ramSpeed,
          laptop.specs?.storageSize,
          laptop.specs?.screenPanel,
          ...(laptop.phones || []).map((p) => `${p.salesmanName || ''} ${p.label || ''} ${p.number || ''}`),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') {
        const pa = a.price ?? Number.POSITIVE_INFINITY;
        const pb = b.price ?? Number.POSITIVE_INFINITY;
        return pa - pb;
      }
      if (sortBy === 'price_desc') {
        const pa = a.price ?? -1;
        const pb = b.price ?? -1;
        return pb - pa;
      }
      if (sortBy === 'ram_desc') {
        return parseRamGb(b.specs?.ramSize) - parseRamGb(a.specs?.ramSize);
      }
      if (sortBy === 'shortlist_first') {
        if (Boolean(b.shortlisted) !== Boolean(a.shortlisted)) {
          return b.shortlisted ? 1 : -1;
        }
        return (b.createdAt || 0) - (a.createdAt || 0);
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }, [brandFilter, gpuFilter, laptops, minRamFilter, quickFilter, search, shopMap, sortBy]);

  const activeAdvancedCount = [brandFilter, minRamFilter, gpuFilter].filter(Boolean).length;

  return (
    <section aria-labelledby="laptops-view-heading">
      <div className="view-header">
        <div>
          <h1 id="laptops-view-heading" className="view-title">
            Logged Laptops
          </h1>
          <p className="view-subtitle">
            {laptops.length === 0
              ? 'Log brand-new laptop candidates, specs, photos, and contacts as you shop.'
              : `${filteredLaptops.length} of ${laptops.length} logged across ${shops.length} ${shops.length === 1 ? 'shop' : 'shops'}`}
          </p>
        </div>
      </div>

      {laptops.length > 0 && (
        <div className="toolbar-panel">
          <div className="search-row">
            <div className="search-input-wrap">
              <span className="search-icon">
                <SearchIcon size={18} />
              </span>
              <input
                type="search"
                className="search-input"
                placeholder="Search model, CPU, GPU, shop, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search logged laptops"
              />
              {search && (
                <button
                  type="button"
                  className="search-clear-btn"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                >
                  <CloseIcon size={16} />
                </button>
              )}
            </div>

            <button
              type="button"
              className={`filter-toggle-btn ${showAdvanced || activeAdvancedCount > 0 ? 'is-active' : ''}`}
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((prev) => !prev)}
            >
              <FilterIcon size={17} />
              <span>Filters{activeAdvancedCount > 0 ? ` (${activeAdvancedCount})` : ''}</span>
            </button>
          </div>

          <div className="chip-scroll-row">
            <button
              type="button"
              className={`filter-pill ${quickFilter === 'all' ? 'is-selected' : ''}`}
              onClick={() => setQuickFilter('all')}
            >
              All ({laptops.length})
            </button>
            <button
              type="button"
              className={`filter-pill ${quickFilter === 'shortlist' ? 'is-selected' : ''}`}
              onClick={() => setQuickFilter('shortlist')}
            >
              Shortlisted ({laptops.filter((l) => l.shortlisted).length})
            </button>
            <button
              type="button"
              className={`filter-pill ${quickFilter === 'in_stock' ? 'is-selected' : ''}`}
              onClick={() => setQuickFilter('in_stock')}
            >
              In Stock
            </button>

            {shops.map((shop) => {
              const count = shopCounts.get(shop.id) || 0;
              if (count === 0) return null;
              const chipKey = `shop:${shop.id}`;
              return (
                <button
                  key={shop.id}
                  type="button"
                  className={`filter-pill ${quickFilter === chipKey ? 'is-selected' : ''}`}
                  onClick={() => setQuickFilter(chipKey)}
                >
                  {shop.name} ({count})
                </button>
              );
            })}

            <select
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort laptops"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="ram_desc">RAM: High to Low</option>
              <option value="shortlist_first">Shortlisted First</option>
            </select>
          </div>

          {showAdvanced && (
            <div className="advanced-filters">
              <div className="filter-field-row">
                <label className="field-group">
                  <span className="field-label">Brand</span>
                  <select
                    className="select-input"
                    value={brandFilter}
                    onChange={(e) => setBrandFilter(e.target.value)}
                  >
                    <option value="">All Brands</option>
                    {availableBrands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field-group">
                  <span className="field-label">Minimum RAM</span>
                  <select
                    className="select-input"
                    value={minRamFilter}
                    onChange={(e) => setMinRamFilter(e.target.value)}
                  >
                    <option value="">Any RAM</option>
                    <option value="16">16GB+</option>
                    <option value="24">24GB+</option>
                    <option value="32">32GB+</option>
                    <option value="64">64GB+</option>
                  </select>
                </label>
              </div>

              <div className="filter-field-row">
                <label className="field-group">
                  <span className="field-label">GPU</span>
                  <select
                    className="select-input"
                    value={gpuFilter}
                    onChange={(e) => setGpuFilter(e.target.value)}
                  >
                    <option value="">Any GPU</option>
                    {availableGpus.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="field-group" style={{ justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setBrandFilter('');
                      setMinRamFilter('');
                      setGpuFilter('');
                      setQuickFilter('all');
                      setSearch('');
                    }}
                  >
                    Reset All
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {laptops.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <LaptopIcon size={28} />
          </div>
          <h2>Ready for your laptop hunt</h2>
          <p>
            Log each brand-new laptop with quick spec chips, showroom photos, multiple
            salesman/WhatsApp numbers, and group multiple options per shop.
          </p>
          <div className="empty-state-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenNewLaptop()}
            >
              <PlusIcon size={18} />
              <span>Log First Laptop</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={onLoadDemo}>
              Try Sample Shopping Trip
            </button>
          </div>
        </div>
      ) : filteredLaptops.length === 0 ? (
        <div className="empty-state">
          <h2>No laptops match your filters</h2>
          <p>Try clearing your search or switching back to All shops.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setSearch('');
              setQuickFilter('all');
              setBrandFilter('');
              setMinRamFilter('');
              setGpuFilter('');
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="laptops-grid">
          {filteredLaptops.map((laptop) => (
            <LaptopCard
              key={laptop.id}
              laptop={laptop}
              shop={shopMap.get(laptop.shopId)}
              isCompared={compareIds.includes(laptop.id)}
              onOpenDetail={onOpenDetail}
              onOpenShop={onOpenShop}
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
