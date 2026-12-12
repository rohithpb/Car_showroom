import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useMotionValueEvent, AnimatePresence } from 'framer-motion';
import { RotateCw, ChevronDown, ArrowUp } from 'lucide-react';
import { useShowroom } from '../context/ShowroomContext';
import { SpecsPanel } from './SpecsPanel';
import { ResolvedImage, useResolvedMedia } from './MediaAsset';

function GarageSlide({ car, onOpenDetails, nextCarName, prevCarName }) {
  const resolvedMp4 = useResolvedMedia(car.video);
  const resolvedWebm = useResolvedMedia(car.videoWebm);
  const resolvedPoster = useResolvedMedia(car.image);
  const hasVideo = Boolean(resolvedMp4 || resolvedWebm);
  const accent = car.accentColor || '#ff1379';

  return (
    <div className="relative w-[100vw] h-full flex flex-col items-center justify-center p-0 overflow-hidden shrink-0">
      <div
        onClick={() => onOpenDetails(car.id)}
        className="relative w-full h-full flex items-center justify-center cursor-pointer group"
        title={`Click ${car.name} to view details`}
      >
        {hasVideo ? (
          <video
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

        <div className="absolute top-24 left-6 sm:left-12 px-3 py-1.5 bg-black/75 border border-white/10 rounded-full backdrop-blur-md flex items-center gap-2 pointer-events-none">
          <RotateCw className="w-3.5 h-3.5 animate-spin" style={{ color: accent, animationDuration: '8s' }} />
          <span className="text-[11px] font-display font-bold tracking-widest text-gray-200 uppercase">
            {hasVideo ? '360° TURNTABLE' : 'STUDIO BAY'}
          </span>
        </div>

        <div className="absolute bottom-16 sm:bottom-12 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-auto">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails(car.id);
            }}
            className="group/btn flex items-center gap-3 px-6 sm:px-8 py-3 rounded-full bg-black/85 backdrop-blur-md text-white font-display font-black italic tracking-widest uppercase text-xs sm:text-sm transition-all transform hover:scale-105 cursor-pointer border"
            style={{
              borderColor: `${accent}99`,
              boxShadow: `0 0 30px ${accent}66`,
            }}
          >
            <span className="w-2.5 h-2.5 rounded-full animate-ping" style={{ backgroundColor: accent }} />
            <span>CLICK {car.name} TO VIEW DETAILS</span>
            <ChevronDown className="w-4 h-4 group-hover/btn:translate-y-0.5 transition-transform" style={{ color: accent }} />
          </button>
          <p className="text-[11px] font-mono text-gray-400 tracking-wider uppercase text-center">
            {nextCarName
              ? `SCROLL DOWN FOR ${nextCarName}`
              : prevCarName
              ? `SCROLL UP TO RETURN TO ${prevCarName}`
              : 'GARAGE SHOWROOM'}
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
  const openCar = cars.find((c) => c.id === openCarId) || null;
  const progressPct = `${((focusedIdx + 1) / totalCars) * 100}%`;

  return (
    <div className="relative min-h-screen bg-[#050608] text-white selection:bg-[#00e5ff] selection:text-black">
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
                  style={{
                    width: progressPct,
                    backgroundColor: focusedCar?.accentColor || '#ff1379',
                  }}
                  className="h-full transition-all duration-300"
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
              <span
                className="font-display font-bold uppercase tracking-wider group-hover:underline"
                style={{ color: focusedCar?.accentColor || '#ff1379' }}
              >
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
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl mx-auto cursor-default flex justify-center"
            >
              <SpecsPanel car={openCar} />
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-6 mb-4 flex justify-center w-full"
            >
              <button
                onClick={() => setOpenCarId(null)}
                className="group flex items-center gap-3 px-10 sm:px-14 py-3.5 sm:py-4 rounded-full text-sm sm:text-base font-display font-black tracking-widest uppercase transition-all duration-300 cursor-pointer transform hover:scale-105 active:scale-95 bg-gradient-to-r from-[#ff1379] to-[#ff2a85] text-white shadow-[0_0_35px_rgba(255,19,121,0.6)]"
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
