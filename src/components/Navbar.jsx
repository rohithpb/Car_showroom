import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Radio, Warehouse, Lock } from 'lucide-react';
import {
  toggleGarageAudio,
  isGarageAudioPlaying,
  subscribeGarageAudio,
} from '../utils/audio';
import brandLogo from '../../images/home page/Need for Speed Garage Logo.png';

export const Navbar = ({
  currentView = 'home',
  activeCategory = 'suv',
  onNavigate,
  onSelectCategory,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [soundActive, setSoundActive] = useState(() => isGarageAudioPlaying());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = subscribeGarageAudio((active) => setSoundActive(active));
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleAudioToggle = () => {
    const active = toggleGarageAudio();
    setSoundActive(active);
  };

  const handleLinkClick = (e, targetHref, category) => {
    e.preventDefault();
    setMobileMenuOpen(false);

    if (location.pathname !== '/') {
      navigate(`/${targetHref}`);
      setTimeout(() => {
        if (targetHref === '#home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const id = targetHref.replace('#', '');
          const elem = document.getElementById(id) || document.getElementById('showcase');
          if (elem) elem.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
      return;
    }

    if (currentView === 'garage') {
      if (onNavigate) onNavigate('home');
    }
    if (category && onSelectCategory) {
      onSelectCategory(category);
    }
    window.location.hash = targetHref;
    setTimeout(() => {
      if (targetHref === '#home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const id = targetHref.replace('#', '');
        const elem = document.getElementById(id) || document.getElementById('showcase');
        if (elem) {
          elem.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }, 60);
  };

  const handleGarageClick = () => {
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/garage');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (onNavigate) onNavigate('garage');
    window.location.hash = '#garage';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <motion.header
      initial={{ y: -70, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#06070a]/90 backdrop-blur-md border-b border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.8)]'
          : 'bg-transparent border-b border-white/5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-16 xl:px-24 h-20 flex items-center justify-between">
        {/* Left: Brand Mark */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, '#home', 'all')}
          className="flex items-center gap-3 group focus:outline-none"
        >
          <div className="relative">
            <img
              src={brandLogo}
              alt="Need for Speed Garage Logo"
              className="h-10 sm:h-12 w-auto object-contain filter drop-shadow-[0_0_8px_rgba(255,19,121,0.5)] transition-transform duration-300 group-hover:scale-105"
            />
            {/* Subtle Neon Underline */}
            <div className="absolute -bottom-1 left-0 w-0 h-[2px] bg-[#ff1379] shadow-[0_0_8px_#ff1379] transition-all duration-300 group-hover:w-full" />
          </div>
        </a>

        {/* Center: Original Navigation Links (HOME, SUV, SUPERCAR, HYPERCAR, GARAGE) */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8">
          {/* 1. HOME (Shows All Cars) */}
          <a
            href="#home"
            onClick={(e) => handleLinkClick(e, '#home', 'all')}
            className={`relative py-2 text-xs sm:text-sm font-display font-semibold italic uppercase tracking-[0.2em] transition-colors duration-200 group ${
              currentView === 'home' && activeCategory === 'all' ? 'text-white font-bold' : 'text-gray-300 hover:text-white'
            }`}
          >
            HOME
            <span
              className={`absolute bottom-0 left-0 h-[2px] bg-[#ff1379] shadow-[0_0_8px_#ff1379] transition-all duration-300 ${
                currentView === 'home' && activeCategory === 'all' ? 'w-full' : 'w-0 group-hover:w-full'
              }`}
            />
          </a>

          {/* 2. SUV (Directs to SUV Collection: Defender & Urus) */}
          <a
            href="#suv"
            onClick={(e) => handleLinkClick(e, '#suv', 'suv')}
            className={`relative py-2 text-xs sm:text-sm font-display font-semibold italic uppercase tracking-[0.2em] transition-colors duration-200 group ${
              currentView === 'home' && activeCategory === 'suv' ? 'text-white font-bold' : 'text-gray-300 hover:text-white'
            }`}
          >
            SUV
            <span
              className={`absolute bottom-0 left-0 h-[2px] bg-[#ff1379] shadow-[0_0_8px_#ff1379] transition-all duration-300 ${
                currentView === 'home' && activeCategory === 'suv' ? 'w-full' : 'w-0 group-hover:w-full'
              }`}
            />
          </a>

          {/* 3. SUPERCAR */}
          <a
            href="#supercar"
            onClick={(e) => handleLinkClick(e, '#supercar', 'supercar')}
            className={`relative py-2 text-xs sm:text-sm font-display font-semibold italic uppercase tracking-[0.2em] transition-colors duration-200 group ${
              currentView === 'home' && activeCategory === 'supercar' ? 'text-white font-bold' : 'text-gray-300 hover:text-white'
            }`}
          >
            SUPERCAR
            <span
              className={`absolute bottom-0 left-0 h-[2px] bg-[#ff8000] shadow-[0_0_8px_#ff8000] transition-all duration-300 ${
                currentView === 'home' && activeCategory === 'supercar' ? 'w-full' : 'w-0 group-hover:w-full'
              }`}
            />
          </a>

          {/* 4. HYPERCAR */}
          <a
            href="#hypercar"
            onClick={(e) => handleLinkClick(e, '#hypercar', 'hypercar')}
            className={`relative py-2 text-xs sm:text-sm font-display font-semibold italic uppercase tracking-[0.2em] transition-colors duration-200 group ${
              currentView === 'home' && activeCategory === 'hypercar' ? 'text-white font-bold' : 'text-gray-300 hover:text-white'
            }`}
          >
            HYPERCAR
            <span
              className={`absolute bottom-0 left-0 h-[2px] bg-[#ff2800] shadow-[0_0_8px_#ff2800] transition-all duration-300 ${
                currentView === 'home' && activeCategory === 'hypercar' ? 'w-full' : 'w-0 group-hover:w-full'
              }`}
            />
          </a>

          {/* 5. GARAGE Button */}
          <button
            onClick={handleGarageClick}
            className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded text-xs sm:text-sm font-display font-bold italic uppercase tracking-[0.2em] transition-all duration-300 cursor-pointer ${
              currentView === 'garage'
                ? 'bg-[#00e5ff] text-black shadow-[0_0_20px_rgba(0,229,255,0.7)] font-black scale-105'
                : 'bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/40 hover:bg-[#00e5ff]/20 shadow-[0_0_12px_rgba(0,229,255,0.25)] hover:scale-105'
            }`}
            title="Open Immersive 360° Virtual Garage"
          >
            <Warehouse className="w-3.5 h-3.5" />
            <span>GARAGE</span>
          </button>
        </nav>

        {/* Right: Garage Actions, Audio & Discreet Admin Symbol */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Audio Engine Button */}
          <button
            onClick={handleAudioToggle}
            type="button"
            className={`flex items-center gap-2 px-3 py-1.5 rounded-sm border text-xs font-display tracking-widest uppercase transition-all duration-300 cursor-pointer ${
              soundActive
                ? 'bg-[#ff1379]/20 border-[#ff1379] text-white shadow-[0_0_12px_rgba(255,19,121,0.4)]'
                : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:border-white/20'
            }`}
            title={soundActive ? 'Mute Garage Atmospheric Sound' : 'Enable Garage Atmospheric Hum'}
            aria-label="Toggle Garage Sound"
          >
            {soundActive ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#ff1379] animate-pulse" />
                <span className="hidden sm:inline text-[#ff1379] font-bold">ATMOSPHERE: ON</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">AUDIO: OFF</span>
              </>
            )}
          </button>

          {/* Fleet Status Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-black/60 border border-white/10 rounded-sm text-[11px] font-display tracking-widest uppercase text-gray-300">
            <Radio className="w-3 h-3 text-[#00e5ff]" />
            <span>{currentView === 'garage' ? 'GARAGE ACTIVE' : 'SHOWROOM ACTIVE'}</span>
          </div>

          {/* Stealthy Symbol-Only Admin Entry (blends into dark bar) */}
          <Link
            to="/admin"
            className="hidden sm:inline-flex items-center justify-center p-1.5 text-gray-600/40 hover:text-gray-300/80 transition-colors duration-300 focus:outline-none"
            aria-label="Management Portal"
          >
            <Lock className="w-3 h-3" />
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-gray-300 hover:text-white border border-white/10 rounded-sm bg-white/5 cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            <div className="w-5 h-4 flex flex-col justify-between">
              <span className={`h-0.5 w-full bg-current transition-transform duration-300 ${mobileMenuOpen ? 'rotate-45 translate-y-1.5' : ''}`}></span>
              <span className={`h-0.5 w-full bg-current transition-opacity duration-300 ${mobileMenuOpen ? 'opacity-0' : ''}`}></span>
              <span className={`h-0.5 w-full bg-current transition-transform duration-300 ${mobileMenuOpen ? '-rotate-45 -translate-y-1.5' : ''}`}></span>
            </div>
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="md:hidden bg-[#07090d]/98 backdrop-blur-xl border-b border-white/10 px-6 py-6 flex flex-col gap-4"
        >
          {/* Mobile GARAGE CTA */}
          <button
            onClick={handleGarageClick}
            className={`text-left text-sm font-display font-bold italic uppercase tracking-[0.2em] p-2.5 rounded flex items-center justify-between cursor-pointer ${
              currentView === 'garage'
                ? 'bg-[#00e5ff] text-black font-extrabold'
                : 'bg-[#00e5ff]/15 text-[#00e5ff] border border-[#00e5ff]/30'
            }`}
          >
            <span className="flex items-center gap-2">
              <Warehouse className="w-4 h-4" />
              <span>GARAGE (IMMERSIVE 360)</span>
            </span>
            <span className="text-xs font-mono">ACTIVE</span>
          </button>

          {/* Mobile HOME */}
          <button
            onClick={(e) => handleLinkClick(e, '#home', 'all')}
            className={`text-left text-sm font-display font-bold italic uppercase tracking-[0.2em] p-2.5 rounded flex items-center justify-between transition-colors cursor-pointer ${
              currentView === 'home' && activeCategory === 'all'
                ? 'bg-[#ff1379]/15 text-[#ff1379] border border-[#ff1379]/40 shadow-[0_0_12px_rgba(255,19,121,0.25)] font-bold'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <span>HOME</span>
            <span className="text-[10px] font-mono text-[#ff1379]">ALL CARS</span>
          </button>

          {/* Mobile SUV */}
          <button
            onClick={(e) => handleLinkClick(e, '#suv', 'suv')}
            className={`text-left text-sm font-display font-bold italic uppercase tracking-[0.2em] p-2.5 rounded flex items-center justify-between transition-colors cursor-pointer ${
              currentView === 'home' && activeCategory === 'suv'
                ? 'bg-[#ff1379]/15 text-[#ff1379] border border-[#ff1379]/40 shadow-[0_0_12px_rgba(255,19,121,0.25)]'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <span>SUV</span>
            <span className="text-[10px] font-mono text-[#00e5ff]">DEFENDER • URUS</span>
          </button>

          {/* Mobile SUPERCAR */}
          <button
            onClick={(e) => handleLinkClick(e, '#supercar', 'supercar')}
            className={`text-left text-sm font-display font-bold italic uppercase tracking-[0.2em] p-2.5 rounded flex items-center justify-between transition-colors cursor-pointer ${
              currentView === 'home' && activeCategory === 'supercar'
                ? 'bg-[#ff8000]/15 text-[#ff8000] border border-[#ff8000]/40 shadow-[0_0_12px_rgba(255,128,0,0.25)] font-bold'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <span>SUPERCAR</span>
            <span className="text-[10px] font-mono text-[#ff8000]">MCLAREN 720S</span>
          </button>

          {/* Mobile HYPERCAR */}
          <button
            onClick={(e) => handleLinkClick(e, '#hypercar', 'hypercar')}
            className={`text-left text-sm font-display font-bold italic uppercase tracking-[0.2em] p-2.5 rounded flex items-center justify-between transition-colors cursor-pointer ${
              currentView === 'home' && activeCategory === 'hypercar'
                ? 'bg-[#ff2800]/15 text-[#ff2800] border border-[#ff2800]/40 shadow-[0_0_12px_rgba(255,40,0,0.25)] font-bold'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <span>HYPERCAR</span>
            <span className="text-[10px] font-mono text-[#ff2800]">FERRARI LAFERRARI</span>
          </button>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-display text-gray-400">
            <span>SHOWROOM FLEET</span>
            <div className="flex items-center gap-2">
              <span className="text-[#00e5ff]">ONLINE</span>
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-gray-600/40 hover:text-gray-300 transition-colors"
                aria-label="Management Portal"
              >
                <Lock className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </motion.header>
  );
};
