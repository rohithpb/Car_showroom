import React, { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  X,
  Calendar,
  FileText,
  MessageCircle,
  GitCompareArrows,
  Calculator,
  ShieldCheck,
} from 'lucide-react';
import { useShowroom } from '../context/ShowroomContext';
import { formatPrice } from '../data/cars';
import { InteractiveCarViewer } from '../components/InteractiveCarViewer';
import { SpecsPanel } from '../components/SpecsPanel';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export function CarDetailPage() {
  const { id } = useParams();
  const {
    vehicles,
    submitCustomerLead,
    compareIds,
    toggleCompareCar,
    setIsCompareOpen,
  } = useShowroom();

  const car = useMemo(
    () => vehicles.find((v) => v.id === id) || vehicles[0],
    [vehicles, id]
  );

  // Interactive EMI / Finance Calculator state
  const basePrice = Number(car?.price) || 250000;
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [tenureMonths, setTenureMonths] = useState(60);
  const [interestRate, setInterestRate] = useState(6.5);

  // Lead Modal State ('test-drive' | 'quote' | null)
  const [leadModal, setLeadModal] = useState(null);
  const [leadTypeChoice, setLeadTypeChoice] = useState('Price Quote');
  const [leadForm, setLeadForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    preferredDate: '',
    preferredTime: '11:00',
    notes: '',
  });
  const [submittingLead, setSubmittingLead] = useState(false);

  const emiSummary = useMemo(() => {
    const downPayment = Math.round((basePrice * downPaymentPct) / 100);
    const principal = Math.max(0, basePrice - downPayment);
    const monthlyRate = interestRate / 12 / 100;
    if (monthlyRate <= 0 || tenureMonths <= 0) {
      return {
        downPayment,
        principal,
        monthlyEmi: Math.round(principal / Math.max(1, tenureMonths)),
        totalInterest: 0,
      };
    }
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    const emi = (principal * monthlyRate * factor) / (factor - 1);
    const totalPayable = emi * tenureMonths;
    return {
      downPayment,
      principal,
      monthlyEmi: Math.round(emi),
      totalInterest: Math.round(totalPayable - principal),
    };
  }, [basePrice, downPaymentPct, tenureMonths, interestRate]);

  if (!car) {
    return (
      <div className="min-h-screen bg-[#050608] text-white flex flex-col items-center justify-center p-6">
        <p className="text-lg font-display uppercase tracking-wider">Vehicle not found</p>
        <Link to="/" className="mt-4 text-sm text-[#00e5ff] underline">
          Return to Showroom
        </Link>
      </div>
    );
  }

  const whatsappDigits = (import.meta.env.VITE_WHATSAPP_NUMBER || '15551234567').replace(
    /\D/g,
    ''
  );
  const whatsappText = encodeURIComponent(
    `Hello Heat Garage Concierge, I am inquiring about the ${car.year} ${car.make} ${car.model} (Stock ID: ${
      car.stockNumber || car.id
    }, Listed: ${formatPrice(car.price)}).`
  );
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${whatsappText}`;

  const handleOpenLeadModal = (mode) => {
    setLeadModal(mode);
    setLeadTypeChoice(mode === 'test-drive' ? 'Test Drive' : 'Price Quote');
  };

  const handleLeadSubmit = async (e) => {
    e.preventDefault();
    setSubmittingLead(true);
    try {
      await submitCustomerLead({
        type: leadModal === 'test-drive' ? 'Test Drive' : leadTypeChoice,
        vehicleId: car.id,
        vehicleName: `${car.year || ''} ${car.make || ''} ${car.model || car.name}`.trim(),
        stockNumber: car.stockNumber || car.id,
        ...leadForm,
      });
      setLeadModal(null);
      setLeadForm({
        customerName: '',
        email: '',
        phone: '',
        preferredDate: '',
        preferredTime: '11:00',
        notes: '',
      });
    } finally {
      setSubmittingLead(false);
    }
  };

  const isCompared = compareIds.includes(car.id);

  return (
    <div className="min-h-screen bg-[#050608] text-white selection:bg-[#ff1379] selection:text-white">
      <Navbar currentView="detail" />

      <main className="pt-24 pb-20 px-4 sm:px-8 md:px-12 lg:px-16 max-w-7xl mx-auto space-y-10">
        {/* Top Breadcrumb & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/#inventory"
            className="inline-flex items-center gap-2 text-xs font-display font-bold italic uppercase tracking-[0.2em] text-gray-400 hover:text-[#00e5ff] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Showroom Inventory</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => toggleCompareCar(car.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
                isCompared
                  ? 'bg-[#00e5ff]/20 border-[#00e5ff] text-[#00e5ff]'
                  : 'bg-white/5 border-white/10 text-gray-300 hover:border-white/30'
              }`}
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              <span>{isCompared ? 'In Compare List' : 'Add to Compare'}</span>
            </button>
            {compareIds.length >= 2 && (
              <button
                type="button"
                onClick={() => setIsCompareOpen(true)}
                className="px-3 py-1.5 rounded bg-[#00e5ff] text-black text-xs font-display font-black uppercase tracking-wider cursor-pointer"
              >
                Compare ({compareIds.length})
              </button>
            )}
          </div>
        </div>

        {/* HERO VEHICLE GRID: GALLERY / 360 VIEW + CONVERSION CARD */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols: Interactive 360° Spin, Video & Studio Photos */}
          <div className="lg:col-span-7">
            <InteractiveCarViewer car={car} initialMode="360" showThumbnails />
          </div>

          {/* Right 5 Cols: Pricing, Stock & Conversion Actions */}
          <div className="lg:col-span-5 space-y-5">
            <div className="nfs-card rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-[#00e5ff]">
                    {car.filterCategory} • {car.stockNumber || 'IN STOCK'}
                  </span>
                  <h1 className="text-3xl sm:text-4xl font-display font-black italic uppercase tracking-wider text-white mt-1 leading-none">
                    {car.year} {car.make} {car.model}
                  </h1>
                  <p className="text-xs font-display tracking-widest uppercase text-gray-400 mt-1">
                    {car.trim || car.subtitle}
                  </p>
                </div>
                <span className="px-3 py-1 rounded border border-[#22c55e]/40 bg-[#22c55e]/15 text-[#4ade80] text-xs font-display font-bold uppercase tracking-wider shrink-0">
                  {car.status}
                </span>
              </div>

              <div className="p-4 rounded-lg bg-[#050608] border border-white/10 flex items-baseline justify-between">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-gray-400">
                    Showroom List Price
                  </div>
                  <div className="text-3xl font-display font-black italic text-[#00e5ff]">
                    {formatPrice(car.price)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-mono uppercase text-gray-400">
                    Est. Financing
                  </div>
                  <div className="text-sm font-display font-bold text-white">
                    {formatPrice(emiSummary.monthlyEmi)} / mo
                  </div>
                </div>
              </div>

              {/* Quick Telemetry Comparison Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Engine', value: car.engine || car.specifications?.[3]?.value },
                  { label: 'Horsepower', value: car.horsepower ? `${car.horsepower} HP` : car.metrics?.[0]?.value },
                  { label: '0–100 km/h', value: car.accelerationSec ? `${car.accelerationSec} sec` : car.metrics?.[1]?.value },
                  { label: 'Top Speed', value: car.topSpeedKmh ? `${car.topSpeedKmh} km/h` : car.metrics?.[3]?.value },
                  { label: 'Drivetrain', value: `${car.drivetrain || 'AWD'} • ${car.fuelType || 'Petrol'}` },
                  { label: 'Mileage / Color', value: `${car.mileage || 'Delivery'} • ${car.exteriorColor || 'Bespoke'}` },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-2.5 rounded-lg bg-[#050608]/90 border border-white/5"
                  >
                    <div className="text-[10px] font-mono uppercase text-gray-500">
                      {item.label}
                    </div>
                    <div className="text-xs font-display font-bold text-white truncate mt-0.5">
                      {item.value || '—'}
                    </div>
                  </div>
                ))}
              </div>

              {/* Conversion Action Buttons */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleOpenLeadModal('test-drive')}
                  className="w-full py-3 rounded-lg bg-gradient-to-r from-[#ff1379] to-[#ff2a85] hover:shadow-[0_0_25px_rgba(255,19,121,0.55)] text-white font-display font-black italic uppercase tracking-[0.2em] text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Book a Test Drive</span>
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenLeadModal('quote')}
                    className="py-2.5 px-3 rounded-lg bg-[#00e5ff]/15 border border-[#00e5ff]/40 hover:bg-[#00e5ff]/25 text-[#00e5ff] font-display font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Quote / Reserve</span>
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 px-3 rounded-lg bg-[#22c55e]/15 border border-[#22c55e]/40 hover:bg-[#22c55e]/25 text-[#4ade80] font-display font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Concierge</span>
                  </a>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-gray-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00e5ff]" />
                  VIN: {car.vin || 'VERIFIED'}
                </span>
                <span>{car.interiorTrim || 'Bespoke Trim'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* LOWER GRID: FULL SPECS PANEL + INTERACTIVE EMI / FINANCE CALCULATOR */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
          <div className="lg:col-span-7 nfs-card rounded-xl p-6">
            <SpecsPanel car={car} />
          </div>

          {/* Interactive EMI / Finance Calculator */}
          <div className="lg:col-span-5 nfs-card rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#ff1379]" />
                <h2 className="text-lg font-display font-black italic uppercase tracking-wider text-white">
                  Interactive Finance & EMI Calculator
                </h2>
              </div>
              <span className="text-[10px] font-mono text-[#00e5ff]">LIVE ESTIMATE</span>
            </div>

            <div className="p-4 rounded-xl bg-gradient-to-br from-[#0e1320] to-[#050608] border border-[#00e5ff]/25 text-center">
              <div className="text-[11px] font-mono uppercase tracking-widest text-gray-400">
                Estimated Monthly Payment
              </div>
              <div className="text-4xl font-display font-black italic text-[#00e5ff] mt-1">
                {formatPrice(emiSummary.monthlyEmi)}
                <span className="text-sm font-normal text-gray-400"> / mo</span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-display font-bold uppercase tracking-wider mb-1">
                  <span className="text-gray-300">Down Payment ({downPaymentPct}%)</span>
                  <span className="text-[#00e5ff] font-mono">
                    {formatPrice(emiSummary.downPayment)}
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={downPaymentPct}
                  onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                  className="w-full accent-[#ff1379] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-display font-bold uppercase tracking-wider mb-1">
                  <span className="text-gray-300">Loan Tenure</span>
                  <span className="text-white font-mono">{tenureMonths} Months</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={84}
                  step={12}
                  value={tenureMonths}
                  onChange={(e) => setTenureMonths(Number(e.target.value))}
                  className="w-full accent-[#00e5ff] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-display font-bold uppercase tracking-wider mb-1">
                  <span className="text-gray-300">Interest Rate (APR)</span>
                  <span className="text-white font-mono">{interestRate.toFixed(1)}%</span>
                </div>
                <input
                  type="range"
                  min={3.0}
                  max={15.0}
                  step={0.5}
                  value={interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="w-full accent-[#ff1379] cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs font-mono">
              <div className="p-3 rounded bg-[#050608] border border-white/5">
                <div className="text-[10px] text-gray-500">LOAN PRINCIPAL</div>
                <div className="text-white font-bold mt-0.5">
                  {formatPrice(emiSummary.principal)}
                </div>
              </div>
              <div className="p-3 rounded bg-[#050608] border border-white/5">
                <div className="text-[10px] text-gray-500">TOTAL INTEREST</div>
                <div className="text-[#ff3b91] font-bold mt-0.5">
                  {formatPrice(emiSummary.totalInterest)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      {/* Test Drive / Quote / Reservation Modal */}
      <AnimatePresence>
        {leadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLeadModal(null)}
            className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl bg-[#0a0d14] border border-white/15 shadow-[0_25px_70px_rgba(0,0,0,0.9)] overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#0e121c] border-b border-white/10 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-display font-black italic uppercase tracking-wider text-white">
                    {leadModal === 'test-drive'
                      ? 'Book Private Test Drive'
                      : 'Request Quote / Reserve Vehicle'}
                  </h3>
                  <p className="text-[11px] font-mono text-[#00e5ff]">
                    {car.year} {car.make} {car.model} • {car.stockNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLeadModal(null)}
                  className="p-1.5 rounded border border-white/10 text-gray-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleLeadSubmit} className="p-6 space-y-4">
                {leadModal === 'quote' && (
                  <div className="grid grid-cols-2 gap-2">
                    {['Price Quote', 'Reservation'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setLeadTypeChoice(type)}
                        className={`py-2 rounded text-xs font-display font-bold uppercase tracking-wider border cursor-pointer ${
                          leadTypeChoice === type
                            ? 'bg-[#00e5ff] text-black border-[#00e5ff]'
                            : 'bg-white/5 text-gray-300 border-white/10'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={leadForm.customerName}
                      onChange={(e) =>
                        setLeadForm((p) => ({ ...p, customerName: e.target.value }))
                      }
                      placeholder="Alex Mercer"
                      className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={leadForm.email}
                      onChange={(e) =>
                        setLeadForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="alex@domain.com"
                      className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={leadForm.phone}
                    onChange={(e) => setLeadForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+1 (310) 555-0199"
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                  />
                </div>

                {leadModal === 'test-drive' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                        Preferred Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={leadForm.preferredDate}
                        onChange={(e) =>
                          setLeadForm((p) => ({ ...p, preferredDate: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                        Time Slot
                      </label>
                      <select
                        value={leadForm.preferredTime}
                        onChange={(e) =>
                          setLeadForm((p) => ({ ...p, preferredTime: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                      >
                        <option value="10:00">10:00 AM</option>
                        <option value="12:00">12:00 PM</option>
                        <option value="15:00">03:00 PM</option>
                        <option value="17:00">05:00 PM</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-display font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Notes / Specific Requests
                  </label>
                  <textarea
                    rows={3}
                    value={leadForm.notes}
                    onChange={(e) => setLeadForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Trade-in inquiry, custom delivery, or finance preferences..."
                    className="w-full px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-sm text-white focus:border-[#ff1379] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingLead}
                  className="w-full py-3 rounded-lg bg-gradient-to-r from-[#ff1379] to-[#ff2a85] text-white font-display font-black italic uppercase tracking-[0.2em] text-xs sm:text-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingLead ? 'SUBMITTING...' : 'SUBMIT CONCIERGE REQUEST'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
