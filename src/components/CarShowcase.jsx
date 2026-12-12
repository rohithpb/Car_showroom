import React, { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { SpecsPanel } from './SpecsPanel';
import { InteractiveCarViewer } from './InteractiveCarViewer';

export const CarShowcase = ({ car, sectionId = 'showcase' }) => {
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const bgGlowY = useTransform(scrollYProgress, [0, 1], [-30, 30]);
  const sectionOpacity = useTransform(scrollYProgress, [0, 0.15, 0.85, 1], [0.4, 1, 1, 0.4]);

  const isGreen = car.accentColor === '#22c55e';
  const isOrange = car.accentColor === '#ff8000';
  const isRed = car.accentColor === '#ff2800';

  return (
    <motion.section
      id={sectionId}
      ref={sectionRef}
      style={{ opacity: shouldReduceMotion ? 1 : sectionOpacity }}
      className="relative min-h-screen w-full bg-[#050608] py-12 sm:py-16 md:py-20 px-4 sm:px-8 md:px-12 lg:px-16 flex flex-col justify-center items-center border-t border-b border-white/5"
    >
      {/* Background Ambience */}
      <motion.div
        style={{ y: shouldReduceMotion ? 0 : bgGlowY }}
        className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden"
      >
        <div
          className={`w-[600px] h-[380px] rounded-full blur-[120px] ${
            isRed
              ? 'bg-[#ff2800]/10'
              : isOrange
              ? 'bg-[#ff8000]/10'
              : isGreen
              ? 'bg-[#22c55e]/10'
              : 'bg-[#ff1379]/10'
          }`}
        />
      </motion.div>

      <div className="relative z-10 w-full max-w-6xl xl:max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 xl:gap-12 items-center justify-items-center">
        {/* Left Column: Interactive 360° Spin / Video / Gallery Viewer */}
        <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center space-y-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            <InteractiveCarViewer car={car} initialMode="360" compact />

            {/* Bottom Stage Telemetry Footer */}
            <div className="mt-2 px-4 py-2.5 rounded-lg bg-[#090b10] border border-white/10 flex items-center justify-between text-xs font-mono">
              <span className="flex items-center gap-2 text-gray-300 font-semibold truncate max-w-[260px] sm:max-w-none">
                <span className="w-1.5 h-1.5 bg-[#00e5ff] rounded-full shrink-0"></span>
                {car.specifications?.[0]?.value || car.name}
              </span>
              <span
                className={`font-bold shrink-0 ${
                  isRed ? 'text-[#ff2800]' : isOrange ? 'text-[#ff8000]' : isGreen ? 'text-[#22c55e]' : 'text-[#ff1379]'
                }`}
              >
                {car.metrics?.[0]?.value} • {car.metrics?.[1]?.value}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Right Column: Technical Specifications Panel */}
        <div className="w-full max-w-xl mx-auto flex flex-col justify-center">
          <SpecsPanel car={car} />
        </div>
      </div>
    </motion.section>
  );
};

export const DefenderShowcase = ({ car }) => <CarShowcase car={car} sectionId="defender" />;
export const UrusShowcase = ({ car }) => <CarShowcase car={car} sectionId="urus" />;
