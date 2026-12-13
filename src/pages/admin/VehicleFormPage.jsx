import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Upload,
  Star,
  Trash2,
  GripVertical,
  Plus,
  X,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useShowroom } from '../../context/ShowroomContext';
import { useToast } from '../../context/ToastContext';
import {
  VEHICLE_CATEGORIES,
  VEHICLE_STATUSES,
  FUEL_TYPES,
  DRIVETRAIN_OPTIONS,
  GALLERY_ANGLES,
  ACCENT_COLORS,
  formatPrice,
  buildShowcaseFields,
} from '../../data/cars';
import { uploadVehicleMedia } from '../../services/mediaStorage';
import { ResolvedImage } from '../../components/MediaAsset';
import { VideoFrameManager } from '../../components/admin/VideoFrameManager';

const SUGGESTED_HIGHLIGHTS = [
  'Carbon Ceramic Brakes',
  'Panoramic Glass Roof',
  'Bowers & Wilkins Audio',
  'Active Rear Aero Wing',
  'Forged Carbon Interior Pack',
  'Front Axle Lift System',
];

const EMPTY_FORM = {
  make: '',
  model: '',
  year: 2026,
  trim: '',
  filterCategory: 'Supercar',
  price: 250000,
  stockNumber: '',
  vin: '',
  status: 'Available',
  featured: true,
  accentColor: '#ff1379',
  description: '',
  engine: '',
  horsepower: '',
  torqueNm: '',
  accelerationSec: '',
  topSpeedKmh: '',
  transmission: '7-Speed Dual-Clutch (DCT)',
  drivetrain: 'AWD',
  fuelType: 'Petrol',
  mileage: 'Delivery Mileage',
  exteriorColor: '',
  interiorTrim: '',
  seatingCapacity: '2 Seater',
  displacement: '',
  bodyStyle: '',
  chassis: '',
  suspension: '',
  brakes: '',
  driveModes: '',
  dimensions: '',
  wheelbase: '',
  weight: '',
  infotainment: '',
  audioSystem: '',
  video: '',
  heroVideo: '',
  spinVideo: '',
  spin360Mode: 'video',
  heroVideoSettings: { autoplay: true, loop: true, muted: true, poster: '' },
  frameSequence: [],
  specCallouts: [],
  videoWebm: '',
  gallery: [],
  technicalHighlights: [],
};

export function VehicleFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { vehicles, upsertVehicle } = useShowroom();
  const { addToast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [highlightInput, setHighlightInput] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isEdit) {
      const existing = vehicles.find((v) => v.id === id);
      if (existing) {
        const unifiedVideo = existing.video || existing.spinVideo || existing.heroVideo || '';
        setForm({
          ...EMPTY_FORM,
          ...existing,
          video: unifiedVideo,
          spinVideo: unifiedVideo,
          heroVideo: unifiedVideo,
          technicalHighlights: existing.technicalHighlights || existing.highlights || [],
          gallery: existing.gallery || [],
          frameSequence: existing.frameSequence || [],
          specCallouts: existing.specCallouts || [],
        });
      }
    } else {
      setForm({
        ...EMPTY_FORM,
        stockNumber: `NFS-${Math.floor(100 + Math.random() * 900)}`,
      });
    }
  }, [isEdit, id, vehicles]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleImageFiles = async (files) => {
    const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (fileArray.length === 0) return;

    setUploadingMedia(true);
    try {
      const uploadedItems = await Promise.all(
        fileArray.map(async (file, idx) => {
          const res = await uploadVehicleMedia(file, form.id || 'new-vehicle', 'gallery');
          return {
            id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            url: res.url,
            label: GALLERY_ANGLES[idx % GALLERY_ANGLES.length],
            isCover: form.gallery.length === 0 && idx === 0,
          };
        })
      );
      setForm((prev) => ({
        ...prev,
        gallery: [...prev.gallery, ...uploadedItems],
      }));
      addToast(`Uploaded ${uploadedItems.length} gallery image(s)`, 'success');
    } catch (err) {
      addToast(`Image upload failed: ${err.message}`, 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    const item = {
      id: `img-url-${Date.now()}`,
      url: trimmed,
      label: 'Front Studio',
      isCover: form.gallery.length === 0,
    };
    setForm((prev) => ({ ...prev, gallery: [...prev.gallery, item] }));
    setImageUrlInput('');
  };

  const setCoverImage = (imgId) => {
    setForm((prev) => ({
      ...prev,
      gallery: prev.gallery.map((g) => ({ ...g, isCover: g.id === imgId })),
    }));
  };

  const removeGalleryImage = (imgId) => {
    setForm((prev) => {
      const remaining = prev.gallery.filter((g) => g.id !== imgId);
      if (remaining.length > 0 && !remaining.some((g) => g.isCover)) {
        remaining[0] = { ...remaining[0], isCover: true };
      }
      return { ...prev, gallery: remaining };
    });
  };

  const updateImageLabel = (imgId, label) => {
    setForm((prev) => ({
      ...prev,
      gallery: prev.gallery.map((g) => (g.id === imgId ? { ...g, label } : g)),
    }));
  };

  const moveImage = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= form.gallery.length || fromIdx === toIdx) return;
    setForm((prev) => {
      const copy = [...prev.gallery];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return { ...prev, gallery: copy };
    });
  };

  const addHighlight = (text) => {
    const clean = (text || highlightInput).trim();
    if (!clean) return;
    if (form.technicalHighlights.includes(clean)) {
      setHighlightInput('');
      return;
    }
    setForm((prev) => ({
      ...prev,
      technicalHighlights: [...prev.technicalHighlights, clean],
    }));
    setHighlightInput('');
  };

  const removeHighlight = (idx) => {
    setForm((prev) => ({
      ...prev,
      technicalHighlights: prev.technicalHighlights.filter((_, i) => i !== idx),
    }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.make.trim()) nextErrors.make = 'Make is required';
    if (!form.model.trim()) nextErrors.model = 'Model is required';
    if (!form.year || Number(form.year) < 1950) nextErrors.year = 'Valid year is required';
    if (!form.price || Number(form.price) <= 0) nextErrors.price = 'Valid numeric price is required';
    if (!form.engine.trim()) nextErrors.engine = 'Engine spec is required';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      addToast('Please fix the highlighted form fields', 'error');
      return;
    }

    setSaving(true);
    try {
      const isCuratedSeed = Boolean(
        isEdit && form.id && ['defender-octa', 'urus', 'mclaren-720s', 'laferrari'].includes(form.id)
      );
      await upsertVehicle(
        {
          ...form,
          year: Number(form.year),
          price: Number(form.price),
          horsepower: form.horsepower ? Number(form.horsepower) : undefined,
          torqueNm: form.torqueNm ? Number(form.torqueNm) : undefined,
          accelerationSec: form.accelerationSec ? Number(form.accelerationSec) : undefined,
          topSpeedKmh: form.topSpeedKmh ? Number(form.topSpeedKmh) : undefined,
          ...(isCuratedSeed
            ? {}
            : {
                metrics: undefined,
                specCategories: undefined,
                specifications: undefined,
                subtitle: undefined,
                category: form.filterCategory,
                modelCode: form.trim || String(form.year || 2026),
              }),
          name: isCuratedSeed
            ? form.name
            : `${form.make} ${form.model}`.toUpperCase(),
        },
        isEdit
      );
      navigate('/admin');
    } catch (err) {
      addToast(err.message || 'Failed to save vehicle', 'error');
    } finally {
      setSaving(false);
    }
  };

  const previewCar = buildShowcaseFields({
    ...form,
    name: `${form.make || 'BRAND'} ${form.model || 'MODEL'}`.toUpperCase(),
  });

  return (
    <div className="min-h-screen bg-[#050608] text-white pb-20">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#06070a]/95 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-white/10 bg-white/5 hover:border-[#00e5ff]/50 text-xs font-display font-bold uppercase tracking-wider text-gray-300 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
            <h1 className="text-lg sm:text-xl font-display font-black italic uppercase tracking-wider text-white">
              {isEdit ? `Edit Vehicle // ${form.make} ${form.model}` : 'Add New Showroom Vehicle'}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving || uploadingMedia}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-gradient-to-r from-[#ff1379] to-[#ff2a85] text-white text-xs font-display font-black italic uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(255,19,121,0.45)] cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Vehicle'}</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: MULTI-SECTION FORM */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* SECTION 1: BASIC DETAILS */}
          <section className="nfs-card rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-base font-display font-black italic uppercase tracking-[0.18em] text-[#00e5ff]">
                01 // Basic Vehicle Details
              </h2>
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => updateField('featured', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-10 h-5 bg-white/10 rounded-full peer peer-checked:bg-[#ff1379] relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:bg-white after:rounded-full after:transition-transform peer-checked:after:translate-x-5" />
                <span className="text-xs font-display font-bold uppercase tracking-wider text-gray-200">
                  Featured in Hero Showcase
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Make *
                </label>
                <input
                  type="text"
                  value={form.make}
                  onChange={(e) => updateField('make', e.target.value)}
                  placeholder="e.g. Porsche"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
                {errors.make && <p className="text-[11px] text-[#ff6b52] mt-1">{errors.make}</p>}
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Model *
                </label>
                <input
                  type="text"
                  value={form.model}
                  onChange={(e) => updateField('model', e.target.value)}
                  placeholder="e.g. 911 GT3 RS"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
                {errors.model && <p className="text-[11px] text-[#ff6b52] mt-1">{errors.model}</p>}
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Year *
                </label>
                <input
                  type="number"
                  value={form.year}
                  onChange={(e) => updateField('year', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
                {errors.year && <p className="text-[11px] text-[#ff6b52] mt-1">{errors.year}</p>}
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Trim / Variant
                </label>
                <input
                  type="text"
                  value={form.trim}
                  onChange={(e) => updateField('trim', e.target.value)}
                  placeholder="e.g. Weissach Package"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Category
                </label>
                <select
                  value={form.filterCategory}
                  onChange={(e) => updateField('filterCategory', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                >
                  {VEHICLE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Price (USD Raw Numeric) *
                </label>
                <input
                  type="number"
                  value={form.price}
                  onChange={(e) => updateField('price', e.target.value)}
                  placeholder="250000"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-[#00e5ff] font-mono focus:border-[#ff1379] focus:outline-none"
                />
                <span className="text-[10px] font-mono text-gray-500">
                  Formatted: {formatPrice(form.price)}
                </span>
                {errors.price && <p className="text-[11px] text-[#ff6b52] mt-1">{errors.price}</p>}
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Stock Number
                </label>
                <input
                  type="text"
                  value={form.stockNumber}
                  onChange={(e) => updateField('stockNumber', e.target.value)}
                  placeholder="NFS-POR-005"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm font-mono text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  VIN Number
                </label>
                <input
                  type="text"
                  value={form.vin}
                  onChange={(e) => updateField('vin', e.target.value)}
                  placeholder="WP0AF2A99PS..."
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm font-mono text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                >
                  {VEHICLE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="text-[11px] font-display font-bold uppercase tracking-wider text-gray-400">
                Showcase Accent:
              </span>
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => updateField('accentColor', c.value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-mono cursor-pointer transition-all ${
                    form.accentColor === c.value
                      ? 'border-white text-white bg-white/10'
                      : 'border-white/10 text-gray-400 hover:border-white/30'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: c.value }}
                  />
                  {c.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                Showroom Editorial Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe the engineering, heritage, and bespoke specification..."
                className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
              />
            </div>
          </section>

          {/* SECTION 2: TECHNICAL SPECIFICATIONS */}
          <section className="nfs-card rounded-xl p-6 space-y-4">
            <div className="border-b border-white/10 pb-3">
              <h2 className="text-base font-display font-black italic uppercase tracking-[0.18em] text-[#00e5ff]">
                02 // Technical Specifications
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Engine *
                </label>
                <input
                  type="text"
                  value={form.engine}
                  onChange={(e) => updateField('engine', e.target.value)}
                  placeholder="e.g. 4.0L Twin-Turbo V8"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
                {errors.engine && <p className="text-[11px] text-[#ff6b52] mt-1">{errors.engine}</p>}
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Horsepower (HP)
                </label>
                <input
                  type="number"
                  value={form.horsepower}
                  onChange={(e) => updateField('horsepower', e.target.value)}
                  placeholder="518"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Torque (Nm)
                </label>
                <input
                  type="number"
                  value={form.torqueNm}
                  onChange={(e) => updateField('torqueNm', e.target.value)}
                  placeholder="465"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  0–100 km/h (Seconds)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={form.accelerationSec}
                  onChange={(e) => updateField('accelerationSec', e.target.value)}
                  placeholder="3.2"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Top Speed (km/h)
                </label>
                <input
                  type="number"
                  value={form.topSpeedKmh}
                  onChange={(e) => updateField('topSpeedKmh', e.target.value)}
                  placeholder="296"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Transmission
                </label>
                <input
                  type="text"
                  value={form.transmission}
                  onChange={(e) => updateField('transmission', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Drivetrain
                </label>
                <select
                  value={form.drivetrain}
                  onChange={(e) => updateField('drivetrain', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                >
                  {DRIVETRAIN_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Fuel Type
                </label>
                <select
                  value={form.fuelType}
                  onChange={(e) => updateField('fuelType', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                >
                  {FUEL_TYPES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Mileage / Odometer
                </label>
                <input
                  type="text"
                  value={form.mileage}
                  onChange={(e) => updateField('mileage', e.target.value)}
                  placeholder="120 km"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Exterior Color
                </label>
                <input
                  type="text"
                  value={form.exteriorColor}
                  onChange={(e) => updateField('exteriorColor', e.target.value)}
                  placeholder="e.g. GT Silver Metallic"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Interior Trim
                </label>
                <input
                  type="text"
                  value={form.interiorTrim}
                  onChange={(e) => updateField('interiorTrim', e.target.value)}
                  placeholder="e.g. Black Leather & Race-Tex"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Displacement
                </label>
                <input
                  type="text"
                  value={form.displacement}
                  onChange={(e) => updateField('displacement', e.target.value)}
                  placeholder="e.g. 3,996 cc"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Seating Capacity
                </label>
                <input
                  type="text"
                  value={form.seatingCapacity}
                  onChange={(e) => updateField('seatingCapacity', e.target.value)}
                  placeholder="e.g. 2 Seater"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Body Style / Variants
                </label>
                <input
                  type="text"
                  value={form.bodyStyle}
                  onChange={(e) => updateField('bodyStyle', e.target.value)}
                  placeholder="e.g. Coupe & Spider"
                  className="w-full px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                />
              </div>
            </div>

            {/* Chassis, Suspension, Dimensions & Cabin Tech (Matches Existing Showcase Cars) */}
            <div className="pt-3 border-t border-white/10 space-y-3">
              <div className="text-[11px] font-display font-bold uppercase tracking-[0.18em] text-gray-400">
                Chassis, Dimensions &amp; Cabin Telemetry (Optional — Populates Spec Tabs)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Chassis Architecture
                  </label>
                  <input
                    type="text"
                    value={form.chassis}
                    onChange={(e) => updateField('chassis', e.target.value)}
                    placeholder="e.g. Carbon-Fibre Monocoque"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Suspension
                  </label>
                  <input
                    type="text"
                    value={form.suspension}
                    onChange={(e) => updateField('suspension', e.target.value)}
                    placeholder="e.g. Adaptive Air / Double Wishbone"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Braking System
                  </label>
                  <input
                    type="text"
                    value={form.brakes}
                    onChange={(e) => updateField('brakes', e.target.value)}
                    placeholder="e.g. Carbon-Ceramic 10-Piston"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Dimensions (L × W × H)
                  </label>
                  <input
                    type="text"
                    value={form.dimensions}
                    onChange={(e) => updateField('dimensions', e.target.value)}
                    placeholder="e.g. 4,543 × 2,161 × 1,196 mm"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Wheelbase
                  </label>
                  <input
                    type="text"
                    value={form.wheelbase}
                    onChange={(e) => updateField('wheelbase', e.target.value)}
                    placeholder="e.g. 2,670 mm"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Kerb / Dry Weight
                  </label>
                  <input
                    type="text"
                    value={form.weight}
                    onChange={(e) => updateField('weight', e.target.value)}
                    placeholder="e.g. 1,450 kg"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Drive Modes
                  </label>
                  <input
                    type="text"
                    value={form.driveModes}
                    onChange={(e) => updateField('driveModes', e.target.value)}
                    placeholder="e.g. Comfort, Sport, Track"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Infotainment &amp; Display
                  </label>
                  <input
                    type="text"
                    value={form.infotainment}
                    onChange={(e) => updateField('infotainment', e.target.value)}
                    placeholder="e.g. Digital Track Cluster & Apple CarPlay"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Audio System
                  </label>
                  <input
                    type="text"
                    value={form.audioSystem}
                    onChange={(e) => updateField('audioSystem', e.target.value)}
                    placeholder="e.g. Bowers & Wilkins Surround"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 3: RICH MEDIA UPLOADER */}
          <section className="nfs-card rounded-xl p-6 space-y-5">
            <div className="border-b border-white/10 pb-3 flex items-center justify-between">
              <h2 className="text-base font-display font-black italic uppercase tracking-[0.18em] text-[#00e5ff]">
                03 // Studio Photo Gallery Uploader
              </h2>
              {uploadingMedia && (
                <span className="text-xs font-mono text-[#ff1379] animate-pulse">
                  UPLOADING MEDIA...
                </span>
              )}
            </div>

            {/* Drag-and-drop multi-image zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                handleImageFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
                isDraggingOver
                  ? 'border-[#ff1379] bg-[#ff1379]/10'
                  : 'border-white/15 bg-[#050608]/80 hover:border-[#00e5ff]/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => handleImageFiles(e.target.files)}
                className="hidden"
              />
              <Upload className="w-7 h-7 text-[#00e5ff] mx-auto mb-2" />
              <p className="text-sm font-display font-bold uppercase tracking-wider text-white">
                Drag & Drop Studio Images Here or Click to Browse
              </p>
              <p className="text-xs font-mono text-gray-400 mt-1">
                Front Studio, Rear Studio, Interior, Engine Bay • Drag thumbnails below to reorder
              </p>
            </div>

            {/* Add Image by URL */}
            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste direct image URL (https://... or /images/...)"
                className="flex-1 px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-4 py-2 rounded-lg bg-white/5 border border-white/15 hover:border-[#00e5ff] text-xs font-display font-bold uppercase tracking-wider text-white cursor-pointer"
              >
                Add URL
              </button>
            </div>

            {/* Gallery Thumbnails with Drag-to-Reorder + Cover Selector */}
            {form.gallery.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {form.gallery.map((item, idx) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedIdx !== null) {
                        moveImage(draggedIdx, idx);
                        setDraggedIdx(null);
                      }
                    }}
                    className={`rounded-lg bg-[#07090f] border p-2 space-y-2 transition-all ${
                      item.isCover ? 'border-[#ff1379]' : 'border-white/10'
                    }`}
                  >
                    <div className="relative aspect-video rounded overflow-hidden bg-black">
                      <ResolvedImage
                        src={item.url}
                        alt={item.label}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-black/80 px-1.5 py-0.5 rounded text-[10px] font-mono text-gray-300 cursor-grab">
                        <GripVertical className="w-3 h-3 text-gray-400" />
                        <span>#{idx + 1}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(item.id)}
                        className="absolute top-1.5 right-1.5 p-1 rounded bg-black/80 text-gray-300 hover:text-[#ff6b52] cursor-pointer"
                        title="Remove image"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-1.5">
                      <select
                        value={item.label}
                        onChange={(e) => updateImageLabel(item.id, e.target.value)}
                        className="flex-1 px-2 py-1 rounded bg-[#050608] border border-white/10 text-[10px] font-mono text-gray-200 focus:outline-none"
                      >
                        {GALLERY_ANGLES.map((angle) => (
                          <option key={angle} value={angle}>
                            {angle}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setCoverImage(item.id)}
                        className={`px-2 py-1 rounded text-[10px] font-display font-bold uppercase cursor-pointer flex items-center gap-1 ${
                          item.isCover
                            ? 'bg-[#ff1379] text-white'
                            : 'bg-white/5 text-gray-400 hover:text-white'
                        }`}
                        title="Set as Cover Image"
                      >
                        <Star className={`w-2.5 h-2.5 ${item.isCover ? 'fill-white' : ''}`} />
                        {item.isCover ? 'Cover' : 'Set'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-gray-500">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, idx - 1)}
                        className="hover:text-white disabled:opacity-30 cursor-pointer flex items-center"
                      >
                        <ChevronLeft className="w-3 h-3" /> Prev
                      </button>
                      <button
                        type="button"
                        disabled={idx === form.gallery.length - 1}
                        onClick={() => moveImage(idx, idx + 1)}
                        className="hover:text-white disabled:opacity-30 cursor-pointer flex items-center"
                      >
                        Next <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </section>

          {/* SECTION 4: VIDEOS & 360° FRAME SHOWCASE */}
          <VideoFrameManager
            form={form}
            setForm={setForm}
            onNotify={(msg, type) => addToast(msg, type)}
          />

          {/* SECTION 5: KEY FEATURES & HIGHLIGHTS */}
          <section className="nfs-card rounded-xl p-6 space-y-4">
            <div className="border-b border-white/10 pb-3">
              <h2 className="text-base font-display font-black italic uppercase tracking-[0.18em] text-[#00e5ff]">
                05 // Key Features & Highlights
              </h2>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={highlightInput}
                onChange={(e) => setHighlightInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addHighlight();
                  }
                }}
                placeholder="Add highlight (e.g. Carbon Ceramic Brakes) and press Enter..."
                className="flex-1 px-3 py-2.5 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addHighlight()}
                className="px-4 py-2 rounded-lg bg-[#00e5ff] text-black text-xs font-display font-bold uppercase tracking-wider cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>

            {/* Quick-add Suggestions */}
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_HIGHLIGHTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => addHighlight(item)}
                  className="px-2.5 py-1 rounded bg-white/5 border border-white/10 hover:border-[#00e5ff]/40 text-[11px] font-mono text-gray-300 cursor-pointer"
                >
                  + {item}
                </button>
              ))}
            </div>

            {/* Active Chips */}
            <div className="flex flex-wrap gap-2 pt-1">
              {form.technicalHighlights.map((chip, idx) => (
                <span
                  key={`${chip}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ff1379]/15 border border-[#ff1379]/40 text-xs font-display font-semibold text-white"
                >
                  <CheckCircle2 className="w-3 h-3 text-[#ff1379]" />
                  <span>{chip}</span>
                  <button
                    type="button"
                    onClick={() => removeHighlight(idx)}
                    className="text-gray-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </section>
        </form>

        {/* RIGHT COLUMN: STICKY LIVE CARD PREVIEW */}
        <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-display font-bold uppercase tracking-[0.2em] text-gray-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#ff1379]" />
              Live Showroom Card Preview
            </span>
            <span className="text-[10px] font-mono text-[#00e5ff]">REAL-TIME</span>
          </div>

          <div className="nfs-card rounded-xl overflow-hidden border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.85)]">
            <div className="relative aspect-[16/10] bg-black overflow-hidden">
              <ResolvedImage
                src={previewCar.image}
                alt={previewCar.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-transparent to-black/30" />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <span
                  className="px-2.5 py-0.5 rounded text-[10px] font-display font-bold uppercase tracking-wider bg-black/80 border"
                  style={{
                    borderColor: `${previewCar.accentColor}66`,
                    color: previewCar.accentColor,
                  }}
                >
                  {previewCar.filterCategory}
                </span>
                {(form.video || form.spinVideo || (form.frameSequence?.length || 0) > 0) && (
                  <span className="px-2 py-0.5 rounded bg-black/80 border border-[#00e5ff]/40 text-[#00e5ff] text-[10px] font-mono">
                    {form.frameSequence?.length > 0
                      ? `360° (${form.frameSequence.length} FRAMES)`
                      : '360° SPIN'}
                  </span>
                )}
              </div>
              <div className="absolute top-3 right-3">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-display font-bold uppercase tracking-wider bg-black/80 border border-white/20 text-white">
                  {form.status}
                </span>
              </div>
              <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono text-gray-300">
                    {form.year || '2026'} • {form.stockNumber || 'STOCK-TBD'}
                  </div>
                  <h3 className="text-xl font-display font-black italic uppercase tracking-wider text-white leading-tight">
                    {form.make || 'MAKE'} {form.model || 'MODEL'}
                  </h3>
                </div>
                <div className="text-lg font-display font-black text-[#00e5ff] shrink-0">
                  {formatPrice(form.price)}
                </div>
              </div>
            </div>

            <div className="p-4 space-y-3 bg-[#0a0d14]">
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2 rounded bg-[#050608] border border-white/10 text-center">
                  <div className="text-[9px] font-mono text-gray-400">POWER</div>
                  <div className="text-xs font-display font-bold text-[#00e5ff]">
                    {form.horsepower ? `${form.horsepower} HP` : '—'}
                  </div>
                </div>
                <div className="p-2 rounded bg-[#050608] border border-white/10 text-center">
                  <div className="text-[9px] font-mono text-gray-400">0–100</div>
                  <div className="text-xs font-display font-bold text-white">
                    {form.accelerationSec ? `${form.accelerationSec}s` : '—'}
                  </div>
                </div>
                <div className="p-2 rounded bg-[#050608] border border-white/10 text-center">
                  <div className="text-[9px] font-mono text-gray-400">TOP SPEED</div>
                  <div className="text-xs font-display font-bold text-white">
                    {form.topSpeedKmh ? `${form.topSpeedKmh} km/h` : '—'}
                  </div>
                </div>
              </div>

              <p className="text-xs text-gray-400 line-clamp-2">
                {form.description || 'Vehicle editorial summary will appear here...'}
              </p>

              {form.technicalHighlights.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {form.technicalHighlights.slice(0, 3).map((h, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono text-gray-300"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
