import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  GitCompareArrows,
  RotateCw,
  Check,
  X,
} from 'lucide-react';
import { useShowroom } from '../context/ShowroomContext';
import {
  formatPrice,
  VEHICLE_CATEGORIES,
  VEHICLE_STATUSES,
  FUEL_TYPES,
} from '../data/cars';
import { ResolvedImage } from './MediaAsset';

const STATUS_BADGE = {
  Available: 'bg-[#22c55e]/20 border-[#22c55e]/50 text-[#4ade80]',
  Reserved: 'bg-[#ff8000]/20 border-[#ff8000]/50 text-[#ffb347]',
  Sold: 'bg-[#ff2800]/20 border-[#ff2800]/50 text-[#ff6b52]',
};

export function InventoryGrid() {
  const {
    vehicles,
    compareIds,
    toggleCompareCar,
    setCompareIds,
    setIsCompareOpen,
  } = useShowroom();

  const maxVehiclePrice = useMemo(() => {
    const prices = vehicles.map((v) => Number(v.price) || 0);
    return Math.max(4000000, ...prices);
  }, [vehicles]);

  const [search, setSearch] = useState('');
  const [selectedMake, setSelectedMake] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedFuel, setSelectedFuel] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [maxPrice, setMaxPrice] = useState(4500000);
  const [sortBy, setSortBy] = useState('newest');

  const uniqueMakes = useMemo(() => {
    return Array.from(new Set(vehicles.map((v) => v.make).filter(Boolean))).sort();
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = vehicles.filter((v) => {
      const matchSearch =
        !q ||
        `${v.make} ${v.model} ${v.year} ${v.trim} ${v.engine} ${v.stockNumber}`
          .toLowerCase()
          .includes(q);
      const matchMake = selectedMake === 'ALL' || v.make === selectedMake;
      const matchCategory =
        selectedCategory === 'ALL' || v.filterCategory === selectedCategory;
      const matchFuel = selectedFuel === 'ALL' || v.fuelType === selectedFuel;
      const matchStatus = selectedStatus === 'ALL' || v.status === selectedStatus;
      const matchPrice = (Number(v.price) || 0) <= maxPrice;
      return (
        matchSearch &&
        matchMake &&
        matchCategory &&
        matchFuel &&
        matchStatus &&
        matchPrice
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return (Number(a.price) || 0) - (Number(b.price) || 0);
      if (sortBy === 'price-desc') return (Number(b.price) || 0) - (Number(a.price) || 0);
      return (Number(b.year) || 0) - (Number(a.year) || 0);
    });
  }, [
    vehicles,
    search,
    selectedMake,
    selectedCategory,
    selectedFuel,
    selectedStatus,
    maxPrice,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearch('');
    setSelectedMake('ALL');
    setSelectedCategory('ALL');
    setSelectedFuel('ALL');
    setSelectedStatus('ALL');
    setMaxPrice(maxVehiclePrice);
    setSortBy('newest');
  };

  return (
    <section
      id="inventory"
      className="relative w-full bg-[#050608] py-16 sm:py-20 px-4 sm:px-8 md:px-12 lg:px-16 border-t border-white/5"
    >
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-0.5 bg-[#ff1379]/10 border border-[#ff1379]/30 rounded-full mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff1379] animate-pulse" />
              <span className="text-[11px] font-display font-bold tracking-[0.25em] uppercase text-[#ff3b91]">
                LIVE SHOWROOM INVENTORY
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-black italic uppercase tracking-wider text-white">
              CURATED FLEET CATALOG
            </h2>
          </div>

          <div className="text-xs font-mono text-gray-400">
            SHOWING <span className="text-[#00e5ff] font-bold">{filteredVehicles.length}</span> OF{' '}
            {vehicles.length} VEHICLES
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="nfs-card rounded-xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search make, model, trim, engine..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white placeholder-gray-500 focus:border-[#ff1379] focus:outline-none"
              />
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <select
                value={selectedMake}
                onChange={(e) => setSelectedMake(e.target.value)}
                className="px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-gray-200 focus:border-[#00e5ff] focus:outline-none"
              >
                <option value="ALL">All Makes</option>
                {uniqueMakes.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                value={selectedFuel}
                onChange={(e) => setSelectedFuel(e.target.value)}
                className="px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-gray-200 focus:border-[#00e5ff] focus:outline-none"
              >
                <option value="ALL">All Fuel Types</option>
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-gray-200 focus:border-[#00e5ff] focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                {VEHICLE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-[#00e5ff] focus:border-[#00e5ff] focus:outline-none"
              >
                <option value="newest">Sort: Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Category Pills + Price Slider */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 border-t border-white/5">
            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', ...VEHICLE_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                    selectedCategory === cat
                      ? 'bg-[#ff1379] text-white shadow-[0_0_14px_rgba(255,19,121,0.4)]'
                      : 'bg-white/5 border border-white/10 text-gray-400 hover:text-white'
                  }`}
                >
                  {cat === 'ALL' ? 'All Categories' : cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 min-w-[240px]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#00e5ff] shrink-0" />
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] font-mono text-gray-400 mb-0.5">
                    <span>MAX PRICE</span>
                    <span className="text-[#00e5ff] font-bold">{formatPrice(maxPrice)}</span>
                  </div>
                  <input
                    type="range"
                    min={50000}
                    max={maxVehiclePrice}
                    step={25000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#ff1379] cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] font-mono text-gray-400 hover:text-[#ff1379] underline cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Inventory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVehicles.map((car) => {
            const isCompared = compareIds.includes(car.id);
            return (
              <motion.article
                key={car.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="nfs-card rounded-xl overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* Image Stage */}
                  <Link to={`/cars/${car.id}`} className="block relative aspect-[16/10] bg-black overflow-hidden">
                    <ResolvedImage
                      src={car.image}
                      alt={`${car.year} ${car.make} ${car.model}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-transparent to-black/30" />

                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded text-[10px] font-display font-bold uppercase tracking-wider bg-black/80 border"
                        style={{
                          borderColor: `${car.accentColor || '#ff1379'}66`,
                          color: car.accentColor || '#ff1379',
                        }}
                      >
                        {car.filterCategory}
                      </span>
                      {car.video && (
                        <span className="px-2 py-0.5 rounded bg-black/80 border border-[#00e5ff]/40 text-[#00e5ff] text-[10px] font-mono inline-flex items-center gap-1">
                          <RotateCw className="w-2.5 h-2.5" />
                          360°
                        </span>
                      )}
                    </div>

                    <span
                      className={`absolute top-3 right-3 px-2.5 py-0.5 rounded border text-[10px] font-display font-bold uppercase tracking-wider backdrop-blur-md ${
                        STATUS_BADGE[car.status] || STATUS_BADGE.Available
                      }`}
                    >
                      {car.status}
                    </span>

                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-gray-300">
                          {car.year} • {car.stockNumber || 'IN STOCK'}
                        </div>
                        <h3 className="text-xl font-display font-black italic uppercase tracking-wider text-white truncate">
                          {car.make} {car.model}
                        </h3>
                      </div>
                      <div className="text-lg font-display font-black text-[#00e5ff] shrink-0">
                        {formatPrice(car.price)}
                      </div>
                    </div>
                  </Link>

                  {/* Spec Strip */}
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2 rounded bg-[#050608] border border-white/10 text-center">
                        <div className="text-[9px] font-mono text-gray-500">POWER</div>
                        <div className="text-xs font-display font-bold text-[#00e5ff]">
                          {car.horsepower ? `${car.horsepower} HP` : car.metrics?.[0]?.value || '—'}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-[#050608] border border-white/10 text-center">
                        <div className="text-[9px] font-mono text-gray-500">0–100 KM/H</div>
                        <div className="text-xs font-display font-bold text-white">
                          {car.accelerationSec ? `${car.accelerationSec}s` : car.metrics?.[1]?.value || '—'}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-[#050608] border border-white/10 text-center">
                        <div className="text-[9px] font-mono text-gray-500">TOP SPEED</div>
                        <div className="text-xs font-display font-bold text-white">
                          {car.topSpeedKmh ? `${car.topSpeedKmh} km/h` : car.metrics?.[3]?.value || '—'}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-gray-400 line-clamp-2">{car.description}</p>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="px-4 pb-4 pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompareCar(car.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                      isCompared
                        ? 'bg-[#00e5ff]/20 border-[#00e5ff] text-[#00e5ff]'
                        : 'bg-white/5 border-white/10 text-gray-300 hover:border-white/30'
                    }`}
                  >
                    {isCompared ? <Check className="w-3.5 h-3.5" /> : <GitCompareArrows className="w-3.5 h-3.5" />}
                    <span>{isCompared ? 'Selected' : 'Compare'}</span>
                  </button>

                  <Link
                    to={`/cars/${car.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#ff1379]/15 border border-[#ff1379]/40 hover:bg-[#ff1379] text-white text-[11px] font-display font-bold italic uppercase tracking-widest transition-all"
                  >
                    <span>Explore Specs</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </div>

        {filteredVehicles.length === 0 && (
          <div className="nfs-card rounded-xl py-14 text-center space-y-3">
            <p className="text-sm font-display uppercase tracking-wider text-gray-300">
              No vehicles match your search criteria.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded bg-[#ff1379] text-white text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
            >
              Show Full Fleet
            </button>
          </div>
        )}
      </div>

      {/* Floating Side-by-Side Comparison Bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-xl rounded-full bg-[#090c14]/95 backdrop-blur-xl border border-[#00e5ff]/50 shadow-[0_10px_40px_rgba(0,229,255,0.25)] px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs font-display font-bold uppercase tracking-wider text-white">
            <GitCompareArrows className="w-4 h-4 text-[#00e5ff]" />
            <span>{compareIds.length} / 3 Vehicles Selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="p-1.5 rounded-full bg-white/5 text-gray-400 hover:text-white cursor-pointer"
              title="Clear comparison"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={compareIds.length < 2}
              onClick={() => setIsCompareOpen(true)}
              className="px-4 py-1.5 rounded-full bg-[#00e5ff] text-black text-xs font-display font-black italic uppercase tracking-wider cursor-pointer disabled:opacity-40"
            >
              {compareIds.length < 2 ? 'Select 1 More' : 'Compare Now'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
