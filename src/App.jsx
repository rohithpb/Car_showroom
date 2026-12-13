import React, { useState, useEffect, useMemo } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CarShowcase } from './components/CarShowcase';
import { AboutCollection } from './components/AboutCollection';
import { Footer } from './components/Footer';
import { GarageView } from './components/GarageView';
import { CompareModal } from './components/CompareModal';
import { ProtectedRoute } from './components/ProtectedRoute';
import { CarDetailPage } from './pages/CarDetailPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { VehicleFormPage } from './pages/admin/VehicleFormPage';
import { useShowroom } from './context/ShowroomContext';
import { mapCategoryToNavBucket } from './data/cars';

function PublicShowroomHome({ initialView = 'home' }) {
  const { vehicles } = useShowroom();
  const location = useLocation();

  const [currentView, setCurrentView] = useState(() => {
    if (initialView === 'garage') return 'garage';
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#garage')) {
      return 'garage';
    }
    return 'home';
  });

  const [activeCategory, setActiveCategory] = useState(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash.startsWith('#supercar')) return 'supercar';
      if (hash.startsWith('#hypercar')) return 'hypercar';
      if (hash.startsWith('#suv')) return 'suv';
    }
    return 'all';
  });

  useEffect(() => {
    if (initialView === 'garage') {
      setCurrentView('garage');
    }
  }, [initialView]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#garage')) {
        setCurrentView('garage');
      } else {
        setCurrentView('home');
        if (hash.startsWith('#supercar')) {
          setActiveCategory('supercar');
        } else if (hash.startsWith('#hypercar')) {
          setActiveCategory('hypercar');
        } else if (hash.startsWith('#suv')) {
          setActiveCategory('suv');
        } else if (hash === '' || hash.startsWith('#home') || hash.startsWith('#inventory')) {
          setActiveCategory('all');
        }
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [location.hash]);

  const handleNavigate = (view) => {
    setCurrentView(view);
    if (view === 'garage') {
      window.location.hash = '#garage';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setActiveCategory('all');
      window.location.hash = '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCategorySelect = (category) => {
    if (currentView === 'garage') {
      setCurrentView('home');
    }
    setActiveCategory(category);
  };

  // Home page displays every showroom vehicle (newly added + existing curated models)
  // so newly added or duplicated cars are always visible even when bottom catalog is hidden.
  const displayedShowcaseCars = useMemo(() => {
    if (activeCategory === 'all') return vehicles;
    return vehicles.filter(
      (v) => mapCategoryToNavBucket(v.filterCategory || v.category) === activeCategory
    );
  }, [activeCategory, vehicles]);

  const scrollToCarSection = (carId) => {
    const elem = document.getElementById(carId);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050608] text-white selection:bg-[#ff1379] selection:text-white">
      <Navbar
        currentView={currentView}
        activeCategory={activeCategory}
        onNavigate={handleNavigate}
        onSelectCategory={handleCategorySelect}
      />

      {currentView === 'garage' ? (
        <GarageView onBackToHome={() => handleNavigate('home')} />
      ) : (
        <>
          <main>
            <Hero />

            <div id="showcase" className="scroll-mt-20" />

            {/* Compact Showroom Fleet Quick-Jump Strip */}
            {displayedShowcaseCars.length > 0 && (
              <div className="w-full bg-[#07090e]/90 border-t border-white/10 py-4 px-4 sm:px-8">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[11px] font-display font-bold uppercase tracking-[0.2em] text-gray-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ff1379] animate-pulse" />
                    <span>
                      {activeCategory === 'all'
                        ? `SHOWROOM FLEET (${displayedShowcaseCars.length})`
                        : `${activeCategory.toUpperCase()} FLEET (${displayedShowcaseCars.length})`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {displayedShowcaseCars.map((car) => (
                      <button
                        key={car.id}
                        type="button"
                        onClick={() => scrollToCarSection(car.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] hover:bg-[#ff1379]/15 border border-white/10 hover:border-[#ff1379]/50 text-[11px] font-display font-bold italic uppercase tracking-wider text-gray-200 hover:text-white transition-all cursor-pointer"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: car.accentColor || '#ff1379' }}
                        />
                        <span>
                          {car.year ? `${car.year} ` : ''}
                          {car.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div
              id={activeCategory === 'all' ? 'all-cars' : activeCategory}
              className="relative scroll-mt-20"
            >
              {displayedShowcaseCars.length > 0 ? (
                displayedShowcaseCars.map((car) => (
                  <CarShowcase key={car.id} car={car} sectionId={car.id} />
                ))
              ) : (
                <section className="py-24 px-4 text-center border-t border-white/5">
                  <p className="text-sm font-display uppercase tracking-[0.2em] text-gray-400 mb-4">
                    No vehicles currently assigned to this category.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleNavigate('home')}
                    className="px-5 py-2.5 rounded bg-[#ff1379] text-white text-xs font-display font-bold uppercase tracking-widest cursor-pointer"
                  >
                    View Full Showroom Fleet
                  </button>
                </section>
              )}
            </div>

            <AboutCollection />
          </main>

          <Footer />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<PublicShowroomHome initialView="home" />} />
        <Route path="/garage" element={<PublicShowroomHome initialView="garage" />} />
        <Route path="/cars/:id" element={<CarDetailPage />} />

        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/vehicles/new"
          element={
            <ProtectedRoute>
              <VehicleFormPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/vehicles/edit/:id"
          element={
            <ProtectedRoute>
              <VehicleFormPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <CompareModal />
    </>
  );
}
