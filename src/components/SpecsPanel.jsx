import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Gauge, Compass, Check, ArrowUpRight } from 'lucide-react';
import { formatPrice } from '../data/cars';

export const SpecsPanel = ({ car, hideDetailLink = false }) => {
  const categories = car.specCategories || [];
  const [activeTab, setActiveTab] = useState(categories[0]?.id || 'powertrain');

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === activeTab)) {
      setActiveTab(categories[0].id);
    }
  }, [car.id, categories, activeTab]);

  const currentCategory =
    categories.find((cat) => cat.id === activeTab) || categories[0] || { name: 'SPECS', specs: [] };
  const isGreen = car.accentColor === '#22c55e';
  const isOrange = car.accentColor === '#ff8000';
  const isRed = car.accentColor === '#ff2800';

  return (
    <div className="flex flex-col justify-center w-full max-w-xl mx-auto" id={`${car.id}-specs`}>
      {/* Top Category Badge & Price */}
      <div className="flex items-center justify-between gap-2.5 mb-1.5 flex-wrap">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm font-display font-bold text-[11px] uppercase tracking-wider border ${
              isRed
                ? 'bg-[#ff2800]/15 border-[#ff2800]/30 text-[#ff2800]'
                : isOrange
                ? 'bg-[#ff8000]/15 border-[#ff8000]/30 text-[#ff8000]'
                : isGreen
                ? 'bg-[#22c55e]/15 border-[#22c55e]/30 text-[#22c55e]'
                : 'bg-[#ff1379]/15 border-[#ff1379]/30 text-[#ff1379]'
            }`}
          >
            {car.category}
          </span>
          <span className="text-[11px] font-mono tracking-wider text-gray-400 uppercase">
            MODEL: {car.modelCode}
          </span>
        </div>

        {car.price ? (
          <span className="text-sm font-display font-black italic text-[#00e5ff]">
            {formatPrice(car.price)}
          </span>
        ) : null}
      </div>

      {/* Vehicle Heading */}
      <div className="relative pb-1.5 mb-2 border-b border-white/10">
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-black italic uppercase tracking-wider text-white leading-none">
            {car.name}
          </h2>
          <span className="text-[10px] font-mono text-[#00e5ff] font-bold tracking-widest uppercase border border-[#00e5ff]/30 px-1.5 py-0.5 rounded bg-[#00e5ff]/10">
            {car.status || car.modelCode}
          </span>
        </div>
        <p className="mt-1 text-[11px] sm:text-xs font-display tracking-widest text-gray-300 uppercase font-semibold">
          {car.subtitle}
        </p>
        <div
          className={`absolute bottom-0 left-0 w-20 h-[2px] ${
            isRed ? 'bg-[#ff2800]' : isOrange ? 'bg-[#ff8000]' : isGreen ? 'bg-[#22c55e]' : 'bg-[#ff1379]'
          }`}
        />
      </div>

      {/* Performance Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2">
        {(car.metrics || []).map((metric) => (
          <div
            key={metric.label}
            className="p-1.5 px-2 rounded bg-[#0c0f16] border border-white/10 flex flex-col justify-between"
          >
            <span className="text-[9px] font-mono tracking-wider text-gray-400 uppercase">
              {metric.label}
            </span>
            <span className="text-sm sm:text-base font-display font-black italic tracking-wide mt-0.5 text-[#00e5ff] leading-none">
              {metric.value}
            </span>
            <span className="text-[9px] font-mono text-gray-500 uppercase mt-0.5">
              {metric.sub}
            </span>
          </div>
        ))}
      </div>

      {/* Vehicle Overview Description */}
      <p className="text-[11px] sm:text-xs text-gray-300 font-normal leading-relaxed mb-2 font-body line-clamp-2">
        {car.description}
      </p>

      {/* Category Tabs */}
      {categories.length > 0 && (
        <div className="flex items-center gap-1 p-0.5 bg-black/60 border border-white/10 rounded mb-2 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab(cat.id);
              }}
              className={`flex-1 min-w-[85px] py-1 px-2 rounded text-[10px] font-display font-bold italic tracking-wider uppercase transition-colors cursor-pointer text-center ${
                activeTab === cat.id
                  ? isRed
                    ? 'bg-[#ff2800] text-white font-extrabold shadow-[0_0_12px_rgba(255,40,0,0.4)]'
                    : isOrange
                    ? 'bg-[#ff8000] text-black font-extrabold shadow-[0_0_12px_rgba(255,128,0,0.4)]'
                    : isGreen
                    ? 'bg-[#22c55e] text-black font-extrabold shadow-[0_0_12px_rgba(34,197,94,0.4)]'
                    : 'bg-[#ff1379] text-white shadow-[0_0_12px_rgba(255,19,121,0.4)]'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Technical Specifications Box */}
      <div className="rounded-lg bg-[#0a0d13] border border-white/10 px-3 py-2 mb-1.5">
        <div className="flex items-center justify-between pb-1 mb-1 border-b border-white/10 text-[11px] font-display tracking-wider uppercase text-gray-400">
          <span className="flex items-center gap-1.5 text-white font-bold">
            <Gauge
              className={`w-3 h-3 ${
                isRed ? 'text-[#ff2800]' : isOrange ? 'text-[#ff8000]' : isGreen ? 'text-[#22c55e]' : 'text-[#ff1379]'
              }`}
            />
            {currentCategory.name}
          </span>
          <span className="text-[10px] font-mono text-[#00e5ff] flex items-center gap-1">
            <Check className="w-2.5 h-2.5 text-[#00e5ff]" />
            VERIFIED DATA
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.15 }}
            className="divide-y divide-white/5"
          >
            {(currentCategory.specs || []).map((spec) => (
              <div
                key={spec.label}
                className="py-0.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-[10.5px] leading-tight"
              >
                <span className="font-display font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5 shrink-0">
                  <span
                    className={`w-1 h-1 rounded-sm shrink-0 ${
                      isRed ? 'bg-[#ff2800]' : isOrange ? 'bg-[#ff8000]' : isGreen ? 'bg-[#22c55e]' : 'bg-[#ff1379]'
                    }`}
                  ></span>
                  {spec.label}
                </span>

                <span className="font-display font-semibold tracking-wider text-white text-[10.5px] text-right truncate">
                  {spec.value}
                </span>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Key Architectural & Engineering Highlights */}
      <div className="space-y-1">
        <div className="text-[10.5px] font-display font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
          <Compass
            className={`w-3 h-3 ${
              isRed ? 'text-[#ff2800]' : isOrange ? 'text-[#ff8000]' : isGreen ? 'text-[#22c55e]' : 'text-[#ff1379]'
            }`}
          />
          KEY ENGINEERING HIGHLIGHTS
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
          {(car.technicalHighlights || []).map((highlight, idx) => (
            <div
              key={idx}
              className="px-2 py-1 bg-white/[0.02] border border-white/5 rounded text-[10.5px] text-gray-300 font-display font-medium tracking-wide flex items-center gap-1.5 leading-tight"
            >
              <span
                className={`w-1 h-1 rotate-45 shrink-0 ${
                  isRed ? 'bg-[#ff2800]' : isOrange ? 'bg-[#ff8000]' : isGreen ? 'bg-[#22c55e]' : 'bg-[#ff1379]'
                }`}
              />
              <span className="line-clamp-1">{highlight}</span>
            </div>
          ))}
        </div>
      </div>

      {!hideDetailLink && (
        <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between">
          <span className="text-[10px] font-mono text-gray-400">
            STOCK: {car.stockNumber || car.id}
          </span>
          <Link
            to={`/cars/${car.id}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#ff1379]/15 border border-[#ff1379]/40 hover:bg-[#ff1379] text-white text-[11px] font-display font-bold italic uppercase tracking-widest transition-all"
          >
            <span>Gallery, EMI & Test Drive</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
};
