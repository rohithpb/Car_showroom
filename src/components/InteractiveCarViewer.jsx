import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RotateCw,
  Video,
  Image as ImageIcon,
  Play,
  Pause,
  Maximize2,
  X,
  MoveHorizontal,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';
import { resolveMediaUrl } from '../services/mediaStorage';
import { ResolvedImage, useResolvedMedia } from './MediaAsset';

export function InteractiveCarViewer({
  car,
  initialMode = '360',
  showThumbnails = false,
  compact = false,
}) {
  const accent = car?.accentColor || '#ff1379';
  const frames = useMemo(() => car?.frameSequence || [], [car?.frameSequence]);
  const hasFrames = frames.length > 0;
  const spinVideoRaw = car?.spinVideo || car?.video || '';
  const heroVideoRaw = car?.heroVideo || car?.video || '';
  const videoWebmRaw = car?.videoWebm || '';

  const resolvedSpinVideo = useResolvedMedia(spinVideoRaw);
  const resolvedHeroVideo = useResolvedMedia(heroVideoRaw);
  const resolvedWebm = useResolvedMedia(videoWebmRaw);
  const resolvedPoster = useResolvedMedia(car?.heroVideoSettings?.poster || car?.image);

  const has360Source = hasFrames || Boolean(spinVideoRaw || videoWebmRaw);
  const hasCinematicSource = Boolean(
    (heroVideoRaw || videoWebmRaw) &&
      (hasFrames || (heroVideoRaw && heroVideoRaw !== spinVideoRaw))
  );

  const has360 = hasFrames || Boolean(resolvedSpinVideo || resolvedWebm);
  const hasCinematic = Boolean(
    (resolvedHeroVideo || resolvedWebm) &&
      (hasFrames || (resolvedHeroVideo && resolvedHeroVideo !== resolvedSpinVideo))
  );

  const gallery = useMemo(() => {
    if (Array.isArray(car?.gallery) && car.gallery.length > 0) return car.gallery;
    return [{ id: 'cover', url: car?.image, label: 'Front Studio', isCover: true }];
  }, [car?.gallery, car?.image]);

  const [mode, setMode] = useState(() => {
    if (initialMode === 'gallery') return 'gallery';
    if (initialMode === 'video' && (heroVideoRaw || videoWebmRaw)) return 'video';
    if (hasFrames || spinVideoRaw || videoWebmRaw) return '360';
    if (heroVideoRaw) return 'video';
    return 'gallery';
  });

  // Progressive frame preloader state
  const [resolvedFrameUrls, setResolvedFrameUrls] = useState([]);
  const [loadedFramesCount, setLoadedFramesCount] = useState(0);
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [isAutoSpinning, setIsAutoSpinning] = useState(true);

  // Video scrubbing state
  const spinVideoRef = useRef(null);
  const heroVideoRef = useRef(null);
  const [videoDuration, setVideoDuration] = useState(6);
  const [currentTime, setCurrentTime] = useState(0);
  const [isSpinVideoPlaying, setIsSpinVideoPlaying] = useState(true);
  const [isHeroPlaying, setIsHeroPlaying] = useState(
    car?.heroVideoSettings?.autoplay ?? true
  );

  // Drag interaction state
  const dragStateRef = useRef({ active: false, startX: 0, startVal: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Gallery & Callout HUD state
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showCallouts, setShowCallouts] = useState(true);

  // Keep valid mode when vehicle changes (without prematurely flipping away while idb:// URL resolves)
  useEffect(() => {
    if (mode === '360' && !has360Source) {
      setMode(hasCinematicSource ? 'video' : 'gallery');
    } else if (mode === 'video' && !hasCinematicSource) {
      setMode(has360Source ? '360' : 'gallery');
    }
  }, [car?.id, has360Source, hasCinematicSource, mode]);

  // Progressive preloading for ordered image frame sequences
  useEffect(() => {
    if (!hasFrames) {
      setResolvedFrameUrls([]);
      setLoadedFramesCount(0);
      return undefined;
    }

    let cancelled = false;
    setLoadedFramesCount(0);
    setCurrentFrameIdx(0);

    async function preloadFrames() {
      const urls = await Promise.all(frames.map((f) => resolveMediaUrl(f.url)));
      if (cancelled) return;
      setResolvedFrameUrls(urls);

      let loaded = 0;
      urls.forEach((src) => {
        if (!src) {
          loaded += 1;
          if (!cancelled) setLoadedFramesCount(loaded);
          return;
        }
        const img = new window.Image();
        img.onload = img.onerror = () => {
          loaded += 1;
          if (!cancelled) setLoadedFramesCount(loaded);
        };
        img.src = src;
      });
    }

    preloadFrames();
    return () => {
      cancelled = true;
    };
  }, [frames, hasFrames]);

  // Frame-sequence auto-spin loop
  useEffect(() => {
    if (mode !== '360' || !hasFrames || !isAutoSpinning || isDragging || frames.length <= 1) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setCurrentFrameIdx((prev) => (prev + 1) % frames.length);
    }, 65);
    return () => window.clearInterval(timer);
  }, [mode, hasFrames, isAutoSpinning, isDragging, frames.length]);

  // Sync video time state when playing
  const handleSpinTimeUpdate = () => {
    const vid = spinVideoRef.current;
    if (!vid) return;
    setCurrentTime(vid.currentTime || 0);
  };

  // Drag-to-rotate handlers (works for both Frame Sequences and 360 Video)
  const handlePointerDown = (e) => {
    if (mode !== '360') return;
    const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
    dragStateRef.current = {
      active: true,
      startX: clientX,
      startVal: hasFrames ? currentFrameIdx : currentTime,
    };
    setIsDragging(true);

    if (hasFrames) {
      setIsAutoSpinning(false);
    } else if (spinVideoRef.current) {
      spinVideoRef.current.pause();
      setIsSpinVideoPlaying(false);
    }
  };

  const handlePointerMove = useCallback(
    (e) => {
      if (!dragStateRef.current.active || mode !== '360') return;
      const clientX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      const deltaX = clientX - dragStateRef.current.startX;

      if (hasFrames && frames.length > 1) {
        const sensitivity = Math.max(4, Math.round(320 / frames.length));
        const frameDelta = Math.round(deltaX / sensitivity);
        const total = frames.length;
        const nextIdx = (((dragStateRef.current.startVal + frameDelta) % total) + total) % total;
        setCurrentFrameIdx(nextIdx);
      } else if (spinVideoRef.current && videoDuration > 0) {
        const secondsPerPixel = videoDuration / 360;
        let nextTime = (dragStateRef.current.startVal + deltaX * secondsPerPixel) % videoDuration;
        if (nextTime < 0) nextTime += videoDuration;
        spinVideoRef.current.currentTime = nextTime;
        setCurrentTime(nextTime);
      }
    },
    [mode, hasFrames, frames.length, videoDuration]
  );

  const handlePointerUp = useCallback(() => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
  }, []);

  useEffect(() => {
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('touchend', handlePointerUp);
    return () => {
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [handlePointerUp]);

  const toggleSpinPlayback = () => {
    if (hasFrames) {
      setIsAutoSpinning((v) => !v);
      return;
    }
    const vid = spinVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsSpinVideoPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsSpinVideoPlaying(false);
    }
  };

  const toggleHeroPlayback = () => {
    const vid = heroVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsHeroPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsHeroPlaying(false);
    }
  };

  const scrubToPosition = (value) => {
    if (hasFrames && frames.length > 0) {
      const clamped = Math.max(0, Math.min(frames.length - 1, Math.round(value)));
      setIsAutoSpinning(false);
      setCurrentFrameIdx(clamped);
    } else if (spinVideoRef.current && videoDuration > 0) {
      const clamped = Math.max(0, Math.min(videoDuration, Number(value)));
      spinVideoRef.current.pause();
      setIsSpinVideoPlaying(false);
      spinVideoRef.current.currentTime = clamped;
      setCurrentTime(clamped);
    }
  };

  const jumpToCallout = (callout) => {
    if (!callout) return;
    if (mode !== '360' && has360) {
      setMode('360');
    }
    if (hasFrames && frames.length > 0) {
      const targetFrame =
        callout.unit === 'frame'
          ? Math.max(0, Math.min(frames.length - 1, Number(callout.frameOrTime) - 1))
          : Math.min(
              frames.length - 1,
              Math.round(((Number(callout.frameOrTime) || 0) / Math.max(1, videoDuration)) * (frames.length - 1))
            );
      scrubToPosition(targetFrame);
    } else {
      const targetSec =
        callout.unit === 'seconds'
          ? Number(callout.frameOrTime) || 0
          : ((Number(callout.frameOrTime) || 1) / Math.max(1, frames.length || 60)) * videoDuration;
      scrubToPosition(targetSec);
    }
  };

  // Active callout matched to current frame or timestamp
  const callouts = useMemo(() => car?.specCallouts || [], [car?.specCallouts]);
  const activeCallout = useMemo(() => {
    if (callouts.length === 0) return null;
    const currentMeasure = hasFrames ? currentFrameIdx + 1 : currentTime;
    let best = callouts[0];
    let bestDist = Infinity;
    callouts.forEach((c) => {
      const pos = Number(c.frameOrTime) || 0;
      const dist = Math.abs(pos - currentMeasure);
      if (dist < bestDist) {
        bestDist = dist;
        best = c;
      }
    });
    return best;
  }, [callouts, hasFrames, currentFrameIdx, currentTime]);

  const preloadProgress = hasFrames
    ? Math.round((loadedFramesCount / Math.max(1, frames.length)) * 100)
    : 100;

  const activePhoto = gallery[selectedPhotoIdx] || gallery[0];

  return (
    <div className="w-full space-y-3">
      <div className="relative w-full rounded-xl overflow-hidden bg-black border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
        {/* Top Stage Control Bar */}
        <div className="px-3.5 sm:px-4 py-2.5 bg-[#090b10] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2 h-2 rounded-full animate-pulse shrink-0"
              style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
            />
            <span className="text-[11px] sm:text-xs font-display font-bold uppercase tracking-[0.18em] text-white truncate">
              {mode === '360'
                ? '360° INTERACTIVE SPIN'
                : mode === 'video'
                ? 'CINEMATIC SHOWCASE'
                : 'STUDIO GALLERY'}{' '}
              // {car?.name}
            </span>
          </div>

          {/* 3-Way Mode Switcher */}
          <div className="flex items-center gap-1 bg-black/70 p-1 rounded border border-white/10">
            {has360 && (
              <button
                type="button"
                onClick={() => setMode('360')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  mode === '360'
                    ? 'bg-[#ff1379] text-white shadow-[0_0_12px_rgba(255,19,121,0.45)]'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <RotateCw className="w-3 h-3" />
                <span>360° Spin</span>
              </button>
            )}
            {hasCinematic && (
              <button
                type="button"
                onClick={() => setMode('video')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  mode === 'video'
                    ? 'bg-[#00e5ff] text-black shadow-[0_0_12px_rgba(0,229,255,0.45)]'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Video className="w-3 h-3" />
                <span>Video</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMode('gallery')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-all ${
                mode === 'gallery'
                  ? 'bg-white text-black'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3 h-3" />
              <span>Photos ({gallery.length})</span>
            </button>
          </div>
        </div>

        {/* STAGE VIEWPORT */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          className={`relative w-full aspect-video bg-black flex items-center justify-center select-none overflow-hidden ${
            mode === '360' ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
        >
          {/* MODE 1: 360° INTERACTIVE SPIN (Frames or Video Scrub) */}
          {mode === '360' && (
            <>
              {hasFrames ? (
                <>
                  {resolvedFrameUrls[currentFrameIdx] ? (
                    <img
                      src={resolvedFrameUrls[currentFrameIdx]}
                      alt={`${car?.name} frame ${currentFrameIdx + 1}`}
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  ) : (
                    <ResolvedImage
                      src={car?.image}
                      alt={car?.name}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  )}

                  {/* Progressive Preload Luxury Progress Bar */}
                  {preloadProgress < 100 && (
                    <div className="absolute top-3 inset-x-4 z-20 bg-black/80 backdrop-blur-md border border-white/10 rounded-lg p-2">
                      <div className="flex justify-between text-[10px] font-mono text-gray-300 mb-1">
                        <span>LOADING 60FPS TURNTABLE FRAMES</span>
                        <span className="text-[#00e5ff]">{preloadProgress}%</span>
                      </div>
                      <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#ff1379] to-[#00e5ff] transition-all duration-150"
                          style={{ width: `${preloadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <video
                  ref={spinVideoRef}
                  key={`spin-${resolvedWebm}-${resolvedSpinVideo}`}
                  playsInline
                  autoPlay
                  muted
                  loop
                  poster={resolvedPoster}
                  onLoadedMetadata={(e) => setVideoDuration(e.currentTarget.duration || 6)}
                  onTimeUpdate={handleSpinTimeUpdate}
                  className="w-full h-full object-contain pointer-events-none"
                >
                  {resolvedWebm && <source src={resolvedWebm} type="video/webm" />}
                  {resolvedSpinVideo && <source src={resolvedSpinVideo} type="video/mp4" />}
                </video>
              )}

              {/* Top-left Drag Hint Pill */}
              <div className="absolute top-3 left-3 z-10 px-2.5 py-1 bg-black/80 border border-white/15 rounded backdrop-blur-md flex items-center gap-1.5 pointer-events-none">
                <MoveHorizontal className="w-3.5 h-3.5 text-[#00e5ff]" />
                <span className="text-[10px] font-display font-bold tracking-widest text-gray-200 uppercase">
                  DRAG TO ROTATE 360°
                </span>
              </div>

              {/* Top-right Play/Pause & Callout Toggle */}
              <div
                className="absolute top-3 right-3 z-20 flex items-center gap-1.5"
                onPointerDown={(e) => e.stopPropagation()}
              >
                {callouts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCallouts((v) => !v)}
                    className="p-1.5 rounded bg-black/80 border border-white/15 text-gray-300 hover:text-white cursor-pointer"
                    title={showCallouts ? 'Hide Spec Callouts' : 'Show Spec Callouts'}
                  >
                    {showCallouts ? <Eye className="w-3.5 h-3.5 text-[#00e5ff]" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleSpinPlayback}
                  className="px-2.5 py-1 rounded bg-black/80 border border-white/15 text-[10px] font-display font-bold uppercase tracking-wider text-white hover:border-[#ff1379] flex items-center gap-1 cursor-pointer"
                >
                  {(hasFrames ? isAutoSpinning : isSpinVideoPlaying) ? (
                    <>
                      <Pause className="w-3 h-3 text-[#ff1379]" />
                      <span>PAUSE</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 text-[#00e5ff]" />
                      <span>AUTO SPIN</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {/* MODE 2: CINEMATIC HERO VIDEO */}
          {mode === 'video' && (
            <div className="relative w-full h-full bg-black flex items-center justify-center">
              <video
                ref={heroVideoRef}
                key={`hero-${resolvedHeroVideo}-${resolvedWebm}`}
                playsInline
                autoPlay={car?.heroVideoSettings?.autoplay ?? true}
                loop={car?.heroVideoSettings?.loop ?? true}
                muted={car?.heroVideoSettings?.muted ?? true}
                controls
                poster={resolvedPoster}
                className="w-full h-full object-contain"
              >
                {resolvedHeroVideo && <source src={resolvedHeroVideo} type="video/mp4" />}
                {resolvedWebm && <source src={resolvedWebm} type="video/webm" />}
              </video>
              {!isHeroPlaying && (
                <button
                  type="button"
                  onClick={toggleHeroPlayback}
                  className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-[#ff1379]/90 text-white flex items-center justify-center shadow-[0_0_25px_rgba(255,19,121,0.6)] cursor-pointer"
                  aria-label="Play Cinematic Video"
                >
                  <Play className="w-6 h-6 fill-white ml-0.5" />
                </button>
              )}
            </div>
          )}

          {/* MODE 3: STUDIO PHOTOS */}
          {mode === 'gallery' && (
            <div
              onClick={() => setLightboxOpen(true)}
              className="relative w-full h-full cursor-zoom-in group"
            >
              <ResolvedImage
                src={activePhoto?.url}
                alt={activePhoto?.label || car?.name}
                className="w-full h-full object-contain"
              />
              <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded bg-black/80 border border-white/20 text-[11px] font-display uppercase tracking-wider text-white flex items-center gap-1.5 opacity-80 group-hover:opacity-100">
                <Maximize2 className="w-3.5 h-3.5 text-[#00e5ff]" />
                <span>Zoom Photo</span>
              </div>
            </div>
          )}

          {/* SYNCHRONIZED SPEC CALLOUT OVERLAY */}
          <AnimatePresence mode="wait">
            {mode === '360' && showCallouts && activeCallout && (
              <motion.div
                key={activeCallout.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.2 }}
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm z-20 rounded-lg bg-[#080b12]/90 backdrop-blur-xl border border-white/15 px-3.5 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.85)] ${
                  compact ? 'hidden sm:block' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[#00e5ff]">
                    <Sparkles className="w-3 h-3 text-[#ff1379]" />
                    {activeCallout.angleLabel || 'Angle'} •{' '}
                    {activeCallout.unit === 'frame'
                      ? `Frame ${activeCallout.frameOrTime}`
                      : `${activeCallout.frameOrTime}s`}
                  </span>
                </div>
                <div className="text-xs font-display font-bold uppercase tracking-wider text-white">
                  {activeCallout.title}
                </div>
                <p className="text-[11px] text-gray-300 leading-snug line-clamp-2">
                  {activeCallout.description}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* SCRUBBER + ANGLE QUICK-JUMP BAR */}
        {mode === '360' && (
          <div className="px-3.5 py-2.5 bg-[#090b10] border-t border-white/10 space-y-2">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono text-gray-400 shrink-0">
                {hasFrames
                  ? `FRAME ${currentFrameIdx + 1}/${frames.length}`
                  : `${currentTime.toFixed(1)}s / ${videoDuration.toFixed(1)}s`}
              </span>
              <input
                type="range"
                min={0}
                max={hasFrames ? Math.max(0, frames.length - 1) : videoDuration || 6}
                step={hasFrames ? 1 : 0.05}
                value={hasFrames ? currentFrameIdx : currentTime}
                onChange={(e) => scrubToPosition(Number(e.target.value))}
                className="flex-1 accent-[#ff1379] cursor-pointer"
                aria-label="360 Degree Scrubber"
              />
            </div>

            {callouts.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono text-gray-500 mr-1">ANGLES:</span>
                {callouts.map((c) => {
                  const isActive = activeCallout?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => jumpToCallout(c)}
                      className={`px-2.5 py-0.5 rounded text-[10px] font-display font-bold uppercase tracking-wider border cursor-pointer transition-all ${
                        isActive
                          ? 'bg-[#ff1379]/20 border-[#ff1379] text-white'
                          : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      {c.angleLabel || c.title}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Optional Thumbnail Strip for Gallery Mode */}
      {showThumbnails && gallery.length > 0 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
          {gallery.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => {
                setSelectedPhotoIdx(idx);
                setMode('gallery');
              }}
              className={`relative aspect-video rounded-lg overflow-hidden bg-black border cursor-pointer transition-all ${
                mode === 'gallery' && selectedPhotoIdx === idx
                  ? 'border-[#ff1379] shadow-[0_0_15px_rgba(255,19,121,0.4)]'
                  : 'border-white/10 hover:border-white/30 opacity-75 hover:opacity-100'
              }`}
            >
              <ResolvedImage
                src={img.url}
                alt={img.label}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[9px] font-mono text-gray-200 px-1.5 py-0.5 truncate text-left">
                {img.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Zoom Modal */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-[95] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-6 right-6 p-2.5 rounded-full bg-white/10 text-white hover:bg-[#ff1379] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="max-w-6xl max-h-[88vh] w-full flex flex-col items-center">
              <ResolvedImage
                src={activePhoto?.url}
                alt={activePhoto?.label || car?.name}
                className="max-h-[80vh] w-auto object-contain rounded-lg"
              />
              <span className="mt-3 text-xs font-mono text-gray-400 uppercase tracking-widest">
                {activePhoto?.label} // {car?.year} {car?.make} {car?.model}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
