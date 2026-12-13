import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, useMotionValueEvent, AnimatePresence } from 'framer-motion';
import { RotateCw, ChevronDown, ArrowUp } from 'lucide-react';
import { useShowroom } from '../context/ShowroomContext';
import { SpecsPanel } from './SpecsPanel';
import { ResolvedImage, useResolvedMedia } from './MediaAsset';
import { resolveMediaUrl } from '../services/mediaStorage';

const ACCENT_STYLES = {
  '#ff1379': {
    text: 'text-[#ff1379]',
    bg: 'bg-[#ff1379]',
    pill: 'border-[#ff1379]/60 hover:border-[#ff1379] hover:bg-[#ff1379]/20 shadow-[0_0_30px_rgba(255,19,121,0.5)]',
    icon: 'text-[#ff1379]',
    returnBtn:
      'bg-gradient-to-r from-[#ff1379] to-[#ff2a85] text-white shadow-[0_0_35px_rgba(255,19,121,0.6)] hover:shadow-[0_0_50px_rgba(255,19,121,0.85)]',
  },
  '#22c55e': {
    text: 'text-[#22c55e]',
    bg: 'bg-[#22c55e]',
    pill: 'border-[#22c55e]/60 hover:border-[#22c55e] hover:bg-[#22c55e]/20 shadow-[0_0_30px_rgba(34,197,94,0.5)]',
    icon: 'text-[#22c55e]',
    returnBtn:
      'bg-gradient-to-r from-[#22c55e] to-[#4ade80] text-black shadow-[0_0_35px_rgba(34,197,94,0.6)] hover:shadow-[0_0_50px_rgba(34,197,94,0.85)]',
  },
  '#ff8000': {
    text: 'text-[#ff8000]',
    bg: 'bg-[#ff8000]',
    pill: 'border-[#ff8000]/60 hover:border-[#ff8000] hover:bg-[#ff8000]/20 shadow-[0_0_30px_rgba(255,128,0,0.5)]',
    icon: 'text-[#ff8000]',
    returnBtn:
      'bg-gradient-to-r from-[#ff8000] to-[#f97316] text-black shadow-[0_0_35px_rgba(255,128,0,0.6)] hover:shadow-[0_0_50px_rgba(255,128,0,0.85)]',
  },
  '#ff2800': {
    text: 'text-[#ff2800]',
    bg: 'bg-[#ff2800]',
    pill: 'border-[#ff2800]/60 hover:border-[#ff2800] hover:bg-[#ff2800]/20 shadow-[0_0_30px_rgba(255,40,0,0.5)]',
    icon: 'text-[#ff2800]',
    returnBtn:
      'bg-gradient-to-r from-[#ff2800] to-[#dc2626] text-white shadow-[0_0_35px_rgba(255,40,0,0.6)] hover:shadow-[0_0_50px_rgba(255,40,0,0.85)]',
  },
  '#00e5ff': {
    text: 'text-[#00e5ff]',
    bg: 'bg-[#00e5ff]',
    pill: 'border-[#00e5ff]/60 hover:border-[#00e5ff] hover:bg-[#00e5ff]/20 shadow-[0_0_30px_rgba(0,229,255,0.5)]',
    icon: 'text-[#00e5ff]',
    returnBtn:
      'bg-gradient-to-r from-[#00e5ff] to-[#06b6d4] text-black shadow-[0_0_35px_rgba(0,229,255,0.6)] hover:shadow-[0_0_50px_rgba(0,229,255,0.85)]',
  },
};

function getAccentTheme(accentColor) {
  return ACCENT_STYLES[(accentColor || '').toLowerCase()] || ACCENT_STYLES['#ff1379'];
}

function GarageSlide({ car, index, totalCars, onOpenDetails, nextCarName, prevCarName }) {
  const videoRaw = car.video || car.spinVideo || car.heroVideo || '';
  const resolvedMp4 = useResolvedMedia(videoRaw);
  const resolvedWebm = useResolvedMedia(car.videoWebm);
  const resolvedPoster = useResolvedMedia(car.image);
  const frames = car.frameSequence || [];
  const hasFrames = frames.length > 0;
  const hasVideo = Boolean(resolvedMp4 || resolvedWebm);

  const [frameUrls, setFrameUrls] = useState([]);
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (!hasFrames) {
      setFrameUrls([]);
      return undefined;
    }
    let active = true;
    Promise.all(frames.map((f) => resolveMediaUrl(f.url))).then((urls) => {
      if (active) setFrameUrls(urls.filter(Boolean));
    });
    return () => {
      active = false;
    };
  }, [hasFrames, frames]);

  useEffect(() => {
    if (!hasFrames || frameUrls.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frameUrls.length);
    }, 70);
    return () => window.clearInterval(timer);
  }, [hasFrames, frameUrls.length]);

  const theme = getAccentTheme(car.accentColor);

  let scrollHint = 'GARAGE SHOWROOM';
  if (index === 0 && nextCarName) {
    scrollHint = `SCROLL DOWN TO MOVE TOWARDS ${nextCarName}`;
  } else if (nextCarName && prevCarName) {
    scrollHint = `SCROLL DOWN FOR ${nextCarName} • SCROLL UP FOR ${prevCarName}`;
  } else if (!nextCarName && prevCarName) {
    scrollHint = `SCROLL UP TO RETURN TO ${prevCarName}`;
  } else if (totalCars === 1) {
    scrollHint = `CLICK ${car.name} TO INSPECT FULL SPECIFICATIONS`;
  }

  return (
    <div className="relative w-[100vw] h-full flex flex-col items-center justify-center p-0 overflow-hidden shrink-0">
      {/* Massive Full-Screen Vehicle Interactive Stage */}
      <div
        onClick={() => onOpenDetails(car.id)}
        className="relative w-full h-full flex items-center justify-center cursor-pointer group"
        title={`Click ${car.name} to view details`}
      >
        {hasFrames && frameUrls.length > 0 ? (
          <img
            src={frameUrls[frameIdx]}
            alt={car.name}
            className="w-full h-full max-w-[95vw] max-h-[85vh] object-contain select-none pointer-events-none transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        ) : hasVideo ? (
          <video
            key={`${resolvedWebm}-${resolvedMp4}`}
            playsInline
            autoPlay
            muted
            loop
            poster={resolvedPoster}
            className="w-full h-full max-w-[95vw] max-h-[85vh] object-contain select-none pointer-events-none transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          >
            {resolvedWebm && <source src={resolvedWebm} type="video/webm" />}
            {resolvedMp4 && <source src={resolvedMp4} type="video/mp4" />}
          </video>
        ) : (
          <ResolvedImage
            src={car.image}
            alt={car.name}
            className="w-full h-full max-w-[95vw] max-h-[85vh] object-contain select-none pointer-events-none transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        )}

        {/* 360 Spin Badge in Corner */}
        <div className="absolute top-24 left-6 sm:left-12 px-3 py-1.5 bg-black/75 border border-white/10 rounded-full backdrop-blur-md flex items-center gap-2 pointer-events-none">
          <RotateCw className={`w-3.5 h-3.5 animate-spin ${theme.icon}`} style={{ animationDuration: '8s' }} />
          <span className="text-[11px] font-display font-bold tracking-widest text-gray-200 uppercase">
            {hasVideo || hasFrames ? '360° TURNTABLE' : 'STUDIO BAY'}
          </span>
        </div>

        {/* Click Car to View Details Pill */}
        <div className="absolute bottom-16 sm:bottom-12 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-auto">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(car.id);
            }}
            className={`group/btn flex items-center gap-3 px-6 sm:px-8 py-3 rounded-full bg-black/85 backdrop-blur-md border text-white font-display font-black italic tracking-widest uppercase text-xs sm:text-sm transition-all transform hover:scale-105 cursor-pointer ${theme.pill}`}
          >
            <span className={`w-2.5 h-2.5 rounded-full animate-ping ${theme.bg}`} />
            <span>CLICK {car.name} TO VIEW DETAILS</span>
            <ChevronDown className={`w-4 h-4 group-hover/btn:translate-y-0.5 transition-transform ${theme.icon}`} />
          </button>
          <p className="text-[11px] font-mono text-gray-400 tracking-wider uppercase text-center">
            {scrollHint}
          </p>
        </div>
      </div>
    </div>
  );
}

export const GarageView = () => {
  const { vehicles } = useShowroom();
  const cars = vehicles.length > 0 ? vehicles : [];
  const totalCars = Math.max(1, cars.length);

  const scrollContainerRef = useRef(null);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [openCarId, setOpenCarId] = useState(null);

  const { scrollYProgress } = useScroll({
    target: scrollContainerRef,
    offset: ['start start', 'end end'],
  });

  const endPercent = totalCars > 1 ? `-${((totalCars - 1) / totalCars) * 100}%` : '0%';
  const x = useTransform(scrollYProgress, [0.05, 0.95], ['0%', endPercent]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const idx = Math.min(totalCars - 1, Math.max(0, Math.floor(latest * totalCars)));
    if (idx !== focusedIdx) setFocusedIdx(idx);
  });

  const panToIdx = (idx) => {
    if (!scrollContainerRef.current || totalCars <= 1) return;
    const containerTop = scrollContainerRef.current.offsetTop;
    const containerHeight = scrollContainerRef.current.offsetHeight - window.innerHeight;
    const ratio = idx / (totalCars - 1);
    window.scrollTo({ top: containerTop + containerHeight * ratio, behavior: 'smooth' });
    setFocusedIdx(idx);
  };

  const cycleNextCar = () => {
    panToIdx((focusedIdx + 1) % totalCars);
  };

  const focusedCar = cars[focusedIdx] || cars[0];
  const focusedTheme = getAccentTheme(focusedCar?.accentColor);
  const openCar = cars.find((c) => c.id === openCarId) || null;
  const openCarTheme = getAccentTheme(openCar?.accentColor);
  const progressPct = `${((focusedIdx + 1) / totalCars) * 100}%`;

  return (
    <div className="relative min-h-screen bg-[#050608] text-white selection:bg-[#00e5ff] selection:text-black">
      {/* Sticky Full-Screen Horizontal Pinning Container */}
      <div
        ref={scrollContainerRef}
        style={{ height: `${Math.max(200, totalCars * 105)}vh` }}
        className="relative bg-[#050608]"
      >
        <div className="sticky top-0 h-screen w-screen overflow-hidden bg-[#050608] flex flex-col justify-between select-none">
          <motion.div
            style={{ x, width: `${totalCars * 100}vw` }}
            className="flex-1 flex items-center pt-16 sm:pt-20"
          >
            {cars.map((car, index) => (
              <GarageSlide
                key={car.id}
                car={car}
                index={index}
                totalCars={totalCars}
                onOpenDetails={(id) => setOpenCarId(id)}
                nextCarName={cars[index + 1]?.name}
                prevCarName={cars[index - 1]?.name}
              />
            ))}
          </motion.div>

          {/* Bottom Telemetry Bar */}
          <div className="relative z-30 px-6 sm:px-12 py-3 bg-[#07090d]/80 backdrop-blur-md border-t border-white/10 flex items-center justify-between text-xs font-mono">
            <div
              onClick={cycleNextCar}
              className="flex items-center gap-3 cursor-pointer group"
              title="Click to cycle next vehicle bay"
            >
              <span className="text-gray-400 group-hover:text-white transition-colors">FLEET SHOWROOM:</span>
              <div className="w-28 sm:w-44 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  style={{ width: progressPct }}
                  className={`h-full transition-all duration-300 ${focusedTheme.bg}`}
                />
              </div>
              <span className="text-gray-300 font-bold uppercase group-hover:text-white transition-colors">
                BAY {String(focusedIdx + 1).padStart(2, '0')} / {String(totalCars).padStart(2, '0')}
              </span>
            </div>

            <div
              onClick={cycleNextCar}
              className="flex items-center gap-3 cursor-pointer group"
              title="Click to cycle car"
            >
              <span className={`font-display font-bold uppercase tracking-wider group-hover:underline ${focusedTheme.text}`}>
                {focusedCar?.name || 'SHOWROOM'} ACTIVE
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Vehicle Specifications Overlay Modal */}
      <AnimatePresence>
        {openCar && (
          <motion.div
            key={openCar.id}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpenCarId(null);
            }}
            className="fixed top-20 inset-x-0 bottom-0 z-40 bg-[#050608]/98 backdrop-blur-2xl overflow-y-auto pt-4 pb-6 px-4 sm:px-8 md:px-12 flex flex-col items-center cursor-pointer"
            title="Click background to go back to car section"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl mx-auto cursor-default flex justify-center"
            >
              <SpecsPanel car={openCar} />
            </div>

            {/* Bottom Return Button */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-6 mb-4 flex justify-center w-full"
            >
              <button
                onClick={() => setOpenCarId(null)}
                className={`group flex items-center gap-3 px-10 sm:px-14 py-3.5 sm:py-4 rounded-full text-sm sm:text-base font-display font-black tracking-widest uppercase transition-all duration-300 cursor-pointer transform hover:scale-105 active:scale-95 ${openCarTheme.returnBtn}`}
              >
                <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5] group-hover:-translate-y-1 transition-transform" />
                <span>CLICK TO GO BACK TO CAR SECTION</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
