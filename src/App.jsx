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

  // Show featured cars in Hero Showcase (or all if none marked featured)
  const showcasePool = useMemo(() => {
    const featuredCars = vehicles.filter((v) => v.featured);
    return featuredCars.length > 0 ? featuredCars : vehicles;
  }, [vehicles]);

  const displayedShowcaseCars = useMemo(() => {
    if (activeCategory === 'all') return showcasePool;
    return vehicles.filter(
      (v) => mapCategoryToNavBucket(v.filterCategory || v.category) === activeCategory
    );
  }, [activeCategory, showcasePool, vehicles]);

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

            <div
              id={activeCategory === 'all' ? 'all-cars' : activeCategory}
              className="relative scroll-mt-20"
            >
              {displayedShowcaseCars.map((car) => (
                <CarShowcase key={car.id} car={car} sectionId={car.id} />
              ))}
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
