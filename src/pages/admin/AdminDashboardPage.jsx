import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  Edit3,
  Copy,
  Trash2,
  Star,
  Car,
  CheckCircle2,
  Clock,
  BadgeDollarSign,
  MessageSquare,
  LogOut,
  ExternalLink,
  Flame,
  Eye,
  Calendar,
  Phone,
  Mail,
} from 'lucide-react';
import { useShowroom } from '../../context/ShowroomContext';
import { useAuth } from '../../context/AuthContext';
import { formatPrice, VEHICLE_STATUSES, VEHICLE_CATEGORIES } from '../../data/cars';
import { ResolvedImage } from '../../components/MediaAsset';
import { FirebaseConfigModal } from '../../components/FirebaseConfigModal';
import brandLogo from '../../../images/home page/Need for Speed Garage Logo.png';

const STATUS_BADGE_MAP = {
  Available: 'bg-[#22c55e]/15 border-[#22c55e]/40 text-[#4ade80]',
  Reserved: 'bg-[#ff8000]/15 border-[#ff8000]/40 text-[#ffb347]',
  Sold: 'bg-[#ff2800]/15 border-[#ff2800]/40 text-[#ff6b52]',
};

const LEAD_STATUS_BADGE = {
  New: 'bg-[#ff1379]/15 border-[#ff1379]/50 text-[#ff3b91]',
  Contacted: 'bg-[#00e5ff]/15 border-[#00e5ff]/40 text-[#00e5ff]',
  Closed: 'bg-white/5 border-white/15 text-gray-400',
};

export function AdminDashboardPage() {
  const {
    vehicles,
    leads,
    dataSource,
    deleteVehicleById,
    duplicateVehicle,
    changeVehicleStatus,
    toggleFeaturedVehicle,
    setLeadStatus,
    removeLeadById,
    syncSeedToFirestore,
  } = useShowroom();
  const { user, logout, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'leads'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [leadTypeFilter, setLeadTypeFilter] = useState('ALL');
  const [leadStatusFilter, setLeadStatusFilter] = useState('ALL');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [firebaseModalOpen, setFirebaseModalOpen] = useState(false);

  // Overview stats
  const stats = useMemo(() => {
    const total = vehicles.length;
    const available = vehicles.filter((v) => v.status === 'Available').length;
    const reserved = vehicles.filter((v) => v.status === 'Reserved').length;
    const sold = vehicles.filter((v) => v.status === 'Sold').length;
    const newLeads = leads.filter((l) => l.status === 'New').length;
    return { total, available, reserved, sold, newLeads };
  }, [vehicles, leads]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((v) => {
      const matchesSearch =
        !q ||
        `${v.make} ${v.model} ${v.year} ${v.trim} ${v.stockNumber} ${v.vin}`
          .toLowerCase()
          .includes(q);
      const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
      const matchesCat =
        categoryFilter === 'ALL' || v.filterCategory === categoryFilter;
      return matchesSearch && matchesStatus && matchesCat;
    });
  }, [vehicles, searchQuery, statusFilter, categoryFilter]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchType = leadTypeFilter === 'ALL' || lead.type === leadTypeFilter;
      const matchStatus = leadStatusFilter === 'ALL' || lead.status === leadStatusFilter;
      return matchType && matchStatus;
    });
  }, [leads, leadTypeFilter, leadStatusFilter]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#050608] text-white selection:bg-[#ff1379] selection:text-white pb-16">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 bg-[#06070a]/95 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3 group">
              <img
                src={brandLogo}
                alt="Need for Speed Garage"
                className="h-9 sm:h-10 w-auto object-contain filter drop-shadow-[0_0_8px_rgba(255,19,121,0.5)]"
              />
            </Link>
            <div className="hidden sm:block h-6 w-px bg-white/10" />
            <div className="hidden sm:block">
              <div className="text-xs font-display font-black italic uppercase tracking-[0.2em] text-white">
                SHOWROOM ADMIN CONSOLE
              </div>
              <div className="text-[10px] font-mono text-gray-400">
                SIGNED IN: {user?.email}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setFirebaseModalOpen(true)}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-mono uppercase tracking-wider border cursor-pointer transition-colors ${
                dataSource === 'firebase'
                  ? 'bg-[#22c55e]/10 border-[#22c55e]/30 text-[#4ade80]'
                  : 'bg-[#ff8000]/10 border-[#ff8000]/30 text-[#ffb347] hover:border-[#ff8000]'
              }`}
              title="Configure or sync Firebase project carshowroom-c5e42"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{dataSource === 'firebase' ? 'Firestore Live' : 'Local Storage • Firebase'}</span>
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/10 bg-white/5 hover:border-[#00e5ff]/50 text-xs font-display font-bold uppercase tracking-wider text-gray-200 hover:text-[#00e5ff] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Showroom</span>
            </Link>

            <Link
              to="/admin/vehicles/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#ff1379] hover:bg-[#ff2a85] text-white text-xs font-display font-bold italic uppercase tracking-widest shadow-[0_0_20px_rgba(255,19,121,0.45)] transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Vehicle</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded border border-white/10 bg-white/5 hover:border-[#ff2800]/50 text-gray-400 hover:text-[#ff6b52] transition-colors cursor-pointer"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 space-y-8">
        {/* Inventory Overview KPI Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            {
              label: 'Total Vehicles',
              value: stats.total,
              icon: Car,
              accent: 'text-[#00e5ff]',
              border: 'border-[#00e5ff]/25',
            },
            {
              label: 'Available Stock',
              value: stats.available,
              icon: CheckCircle2,
              accent: 'text-[#4ade80]',
              border: 'border-[#22c55e]/25',
            },
            {
              label: 'Reserved',
              value: stats.reserved,
              icon: Clock,
              accent: 'text-[#ffb347]',
              border: 'border-[#ff8000]/25',
            },
            {
              label: 'Sold',
              value: stats.sold,
              icon: BadgeDollarSign,
              accent: 'text-[#ff6b52]',
              border: 'border-[#ff2800]/25',
            },
            {
              label: 'New Inquiries',
              value: stats.newLeads,
              icon: MessageSquare,
              accent: 'text-[#ff1379]',
              border: 'border-[#ff1379]/40',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`nfs-card rounded-xl p-4 sm:p-5 border ${card.border} flex flex-col justify-between`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-display font-bold uppercase tracking-[0.15em] text-gray-400">
                    {card.label}
                  </span>
                  <Icon className={`w-4 h-4 ${card.accent}`} />
                </div>
                <div className={`text-3xl font-display font-black italic ${card.accent}`}>
                  {card.value}
                </div>
              </div>
            );
          })}
        </section>

        {/* Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-display font-bold italic uppercase tracking-[0.18em] transition-all cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-[#ff1379] text-white shadow-[0_0_20px_rgba(255,19,121,0.45)]'
                  : 'bg-white/5 text-gray-400 hover:text-white border border-white/10'
              }`}
            >
              Inventory Management ({vehicles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-display font-bold italic uppercase tracking-[0.18em] transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'leads'
                  ? 'bg-[#00e5ff] text-black shadow-[0_0_20px_rgba(0,229,255,0.45)]'
                  : 'bg-white/5 text-gray-400 hover:text-white border border-white/10'
              }`}
            >
              <span>Customer Leads & Bookings ({leads.length})</span>
              {stats.newLeads > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-[#ff1379] text-white">
                  {stats.newLeads} NEW
                </span>
              )}
            </button>
          </div>
        </div>

        {/* TAB 1: INVENTORY MANAGEMENT */}
        {activeTab === 'inventory' && (
          <section className="space-y-4">
            {/* Search & Filters */}
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search make, model, stock ID, VIN..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0b0e16] border border-white/10 text-sm text-white placeholder-gray-500 focus:border-[#ff1379] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2.5 rounded-lg bg-[#0b0e16] border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-gray-200 focus:border-[#00e5ff] focus:outline-none"
                >
                  <option value="ALL">All Categories</option>
                  {VEHICLE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2.5 rounded-lg bg-[#0b0e16] border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-gray-200 focus:border-[#00e5ff] focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  {VEHICLE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Inventory Table */}
            <div className="nfs-card rounded-xl overflow-hidden border border-white/10">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-[#090c12] border-b border-white/10 text-[11px] font-display font-bold uppercase tracking-[0.18em] text-gray-400">
                      <th className="py-3.5 px-4">Vehicle</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Price</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-center">Hero Featured</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-sm">
                    {filteredVehicles.map((car) => (
                      <tr
                        key={car.id}
                        className="hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3.5">
                            <div className="w-20 h-12 rounded-md overflow-hidden bg-black border border-white/10 shrink-0">
                              <ResolvedImage
                                src={car.image}
                                alt={car.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display font-bold italic uppercase tracking-wider text-white truncate">
                                {car.year} {car.make} {car.model}
                              </div>
                              <div className="text-[11px] font-mono text-gray-400 truncate">
                                {car.trim || car.modelCode} • STOCK: {car.stockNumber || 'N/A'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10 text-[11px] font-display font-semibold uppercase tracking-wider text-gray-300">
                            {car.filterCategory}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-display font-bold text-base text-[#00e5ff]">
                          {formatPrice(car.price)}
                        </td>

                        <td className="py-3.5 px-4">
                          <select
                            value={car.status}
                            onChange={(e) => changeVehicleStatus(car, e.target.value)}
                            className={`px-2.5 py-1 rounded border text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer focus:outline-none bg-[#050608] ${
                              STATUS_BADGE_MAP[car.status] || STATUS_BADGE_MAP.Available
                            }`}
                          >
                            {VEHICLE_STATUSES.map((st) => (
                              <option key={st} value={st} className="bg-[#0a0d14] text-white">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => toggleFeaturedVehicle(car)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                              car.featured
                                ? 'bg-[#ff1379]/20 border-[#ff1379]/50 text-[#ff3b91] shadow-[0_0_12px_rgba(255,19,121,0.25)]'
                                : 'bg-white/5 border-white/10 text-gray-500 hover:text-gray-300'
                            }`}
                            title="Toggle Featured in Hero Showcase"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                car.featured ? 'fill-[#ff1379] text-[#ff1379]' : ''
                              }`}
                            />
                            <span>{car.featured ? 'Featured' : 'Standard'}</span>
                          </button>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              to={`/cars/${car.id}`}
                              className="p-2 rounded bg-white/5 border border-white/10 text-gray-300 hover:text-[#00e5ff] hover:border-[#00e5ff]/40 transition-colors"
                              title="View Public Detail Page"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                            <Link
                              to={`/admin/vehicles/edit/${car.id}`}
                              className="p-2 rounded bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:border-white/30 transition-colors"
                              title="Edit Vehicle"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => duplicateVehicle(car)}
                              className="p-2 rounded bg-white/5 border border-white/10 text-gray-300 hover:text-[#00e5ff] hover:border-[#00e5ff]/40 transition-colors cursor-pointer"
                              title="Duplicate Vehicle"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(car)}
                              className="p-2 rounded bg-white/5 border border-white/10 text-gray-300 hover:text-[#ff6b52] hover:border-[#ff2800]/40 transition-colors cursor-pointer"
                              title="Delete Vehicle"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredVehicles.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-gray-500 font-mono text-xs">
                          No vehicles match your current filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: CUSTOMER LEADS & BOOKINGS */}
        {activeTab === 'leads' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {['ALL', 'Test Drive', 'Price Quote', 'Reservation'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setLeadTypeFilter(type)}
                    className={`px-3 py-1.5 rounded text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      leadTypeFilter === type
                        ? 'bg-[#00e5ff] text-black'
                        : 'bg-white/5 border border-white/10 text-gray-400 hover:text-white'
                    }`}
                  >
                    {type === 'ALL' ? 'All Inquiry Types' : type}
                  </button>
                ))}
              </div>

              <select
                value={leadStatusFilter}
                onChange={(e) => setLeadStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0b0e16] border border-white/10 text-xs font-display font-bold uppercase tracking-wider text-gray-200 focus:border-[#00e5ff] focus:outline-none"
              >
                <option value="ALL">All Lead Statuses</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Closed">Closed</option>
              </select>
            </div>

            <div className="nfs-card rounded-xl overflow-hidden border border-white/10">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-[#090c12] border-b border-white/10 text-[11px] font-display font-bold uppercase tracking-[0.18em] text-gray-400">
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Type</th>
                      <th className="py-3.5 px-4">Vehicle</th>
                      <th className="py-3.5 px-4">Schedule / Notes</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-sm">
                    {filteredLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-4">
                          <div className="font-display font-bold text-white uppercase tracking-wide">
                            {lead.customerName}
                          </div>
                          <div className="text-[11px] font-mono text-gray-400 flex items-center gap-1.5 mt-0.5">
                            <Mail className="w-3 h-3 text-[#00e5ff]" />
                            {lead.email}
                          </div>
                          {lead.phone && (
                            <div className="text-[11px] font-mono text-gray-400 flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-[#ff1379]" />
                              {lead.phone}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10 text-[11px] font-display font-bold uppercase tracking-wider text-gray-200">
                            {lead.type}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-display font-semibold text-white">
                            {lead.vehicleName}
                          </div>
                          <div className="text-[10px] font-mono text-gray-500">
                            STOCK: {lead.stockNumber || 'N/A'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 max-w-xs">
                          {lead.preferredDate && (
                            <div className="text-[11px] font-mono text-[#00e5ff] flex items-center gap-1.5 mb-0.5">
                              <Calendar className="w-3 h-3" />
                              {lead.preferredDate} {lead.preferredTime ? `@ ${lead.preferredTime}` : ''}
                            </div>
                          )}
                          <p className="text-xs text-gray-400 line-clamp-2">
                            {lead.notes || '—'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="inline-flex items-center gap-1 bg-black/50 p-1 rounded border border-white/10">
                            {['New', 'Contacted', 'Closed'].map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setLeadStatus(lead.id, st)}
                                className={`px-2 py-1 rounded text-[10px] font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                                  lead.status === st
                                    ? LEAD_STATUS_BADGE[st]
                                    : 'text-gray-500 hover:text-gray-300'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => removeLeadById(lead.id)}
                            className="p-2 rounded bg-white/5 border border-white/10 text-gray-400 hover:text-[#ff6b52] hover:border-[#ff2800]/40 cursor-pointer"
                            title="Delete Inquiry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredLeads.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-gray-500 font-mono text-xs">
                          No customer inquiries match the selected filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl bg-[#0b0e16] border border-[#ff2800]/40 p-6 space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.9)]"
            >
              <h3 className="text-xl font-display font-black italic uppercase tracking-wider text-white">
                Confirm Vehicle Removal
              </h3>
              <p className="text-sm text-gray-300">
                Are you sure you want to permanently remove{' '}
                <span className="text-white font-semibold">
                  {confirmDelete.year} {confirmDelete.make} {confirmDelete.model}
                </span>{' '}
                from the showroom?
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="px-4 py-2 rounded border border-white/15 text-xs font-display font-bold uppercase tracking-wider text-gray-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteVehicleById(confirmDelete.id);
                    setConfirmDelete(null);
                  }}
                  className="px-4 py-2 rounded bg-[#ff2800] hover:bg-[#dc2626] text-white text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
                >
                  Delete Vehicle
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <FirebaseConfigModal
        isOpen={firebaseModalOpen}
        onClose={() => setFirebaseModalOpen(false)}
        onSeedFirestore={syncSeedToFirestore}
        isFirebaseAuthUser={isFirebaseConfigured && user?.mode === 'firebase'}
      />
    </div>
  );
}
