import React, { useState, useRef, useEffect } from 'react';
import {
  Video,
  RotateCw,
  Upload,
  Plus,
  Trash2,
  Sparkles,
  Volume2,
  VolumeX,
  Repeat,
  Play,
  Pause,
  Layers,
  Camera,
  CheckCircle2,
} from 'lucide-react';
import { CALLOUT_ANGLES } from '../../data/cars';
import {
  uploadVehicleMedia,
  uploadFrameSequenceBatch,
  resolveMediaUrl,
} from '../../services/mediaStorage';
import { useResolvedMedia } from '../MediaAsset';

const PRIMARY_ANGLES = [
  { key: 'Front', defaultTitle: 'Front Aero & Powertrain Intake' },
  { key: 'Side', defaultTitle: 'Side Profile, Chassis & Wheels' },
  { key: 'Rear', defaultTitle: 'Rear Diffuser & Active Exhaust' },
];

export function VideoFrameManager({ form, setForm, onNotify }) {
  const videoPreviewRef = useRef(null);
  const videoInputRef = useRef(null);
  const framesInputRef = useRef(null);
  const posterInputRef = useRef(null);

  const [videoDragActive, setVideoDragActive] = useState(false);
  const [framesDragActive, setFramesDragActive] = useState(false);
  const [uploadingStatus, setUploadingStatus] = useState('');
  const [frameUploadProgress, setFrameUploadProgress] = useState(null);

  // Unified single video URL across video / spinVideo / heroVideo
  const activeVideoRaw = form.video || form.spinVideo || form.heroVideo || '';
  const resolvedVideo = useResolvedMedia(activeVideoRaw);
  const resolvedPoster = useResolvedMedia(
    form.heroVideoSettings?.poster || form.gallery?.[0]?.url || form.image
  );

  const heroSettings = form.heroVideoSettings || {
    autoplay: true,
    loop: true,
    muted: true,
    poster: '',
  };

  const frames = form.frameSequence || [];
  const callouts = form.specCallouts || [];

  // Interactive scrubber test state
  const [testFrameIdx, setTestFrameIdx] = useState(0);
  const [testFrameUrls, setTestFrameUrls] = useState([]);
  const [testVideoTime, setTestVideoTime] = useState(0);
  const [testVideoDuration, setTestVideoDuration] = useState(6);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [angleSnapshots, setAngleSnapshots] = useState({});

  // Custom extra callout draft
  const [calloutDraft, setCalloutDraft] = useState({
    frameOrTime: 1,
    unit: form.spin360Mode === 'frames' ? 'frame' : 'seconds',
    angleLabel: 'Interior',
    title: '',
    description: '',
  });

  useEffect(() => {
    let active = true;
    if (frames.length === 0) {
      setTestFrameUrls([]);
      setTestFrameIdx(0);
      return undefined;
    }
    Promise.all(frames.map((f) => resolveMediaUrl(f.url))).then((urls) => {
      if (active) setTestFrameUrls(urls);
    });
    return () => {
      active = false;
    };
  }, [frames]);

  useEffect(() => {
    setCalloutDraft((prev) => ({
      ...prev,
      unit: form.spin360Mode === 'frames' ? 'frame' : 'seconds',
    }));
  }, [form.spin360Mode]);

  const setUnifiedVideoUrl = (url) => {
    setForm((prev) => ({
      ...prev,
      spin360Mode: 'video',
      video: url,
      spinVideo: url,
      heroVideo: url,
    }));
  };

  const updateHeroSetting = (key, value) => {
    setForm((prev) => ({
      ...prev,
      heroVideoSettings: {
        autoplay: true,
        loop: true,
        muted: true,
        poster: '',
        ...(prev.heroVideoSettings || {}),
        [key]: value,
      },
    }));
  };

  const handleVideoUpload = async (file) => {
    if (!file || !file.type.startsWith('video/')) {
      onNotify?.('Please select an MP4 or WebM video file.', 'error');
      return;
    }
    setUploadingStatus('Uploading 360° Showcase Video...');
    try {
      const res = await uploadVehicleMedia(file, form.id || 'draft', 'showcase-video');
      setUnifiedVideoUrl(res.url);
      onNotify?.('Showcase 360° video uploaded', 'success');
    } catch (err) {
      onNotify?.(err.message || 'Video upload failed', 'error');
    } finally {
      setUploadingStatus('');
    }
  };

  const handlePosterUpload = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingStatus('Uploading Custom Poster...');
    try {
      const res = await uploadVehicleMedia(file, form.id || 'draft', 'poster');
      updateHeroSetting('poster', res.url);
      onNotify?.('Custom video poster updated', 'success');
    } catch (err) {
      onNotify?.(err.message || 'Poster upload failed', 'error');
    } finally {
      setUploadingStatus('');
    }
  };

  const handleFramesDrop = async (fileList) => {
    const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      onNotify?.('Drop PNG, WebP, or JPG numbered frame files.', 'error');
      return;
    }
    setUploadingStatus(`Uploading ${imageFiles.length} frames...`);
    setFrameUploadProgress({ done: 0, total: imageFiles.length });
    try {
      const uploaded = await uploadFrameSequenceBatch(
        imageFiles,
        form.id || 'draft',
        (done, total) => setFrameUploadProgress({ done, total })
      );
      setForm((prev) => {
        const merged = [...(prev.frameSequence || []), ...uploaded].sort((a, b) =>
          (a.filename || '').localeCompare(b.filename || '', undefined, {
            numeric: true,
            sensitivity: 'base',
          })
        );
        return {
          ...prev,
          spin360Mode: 'frames',
          frameSequence: merged,
        };
      });
      onNotify?.(`Added ${uploaded.length} sorted 360° frames`, 'success');
    } catch (err) {
      onNotify?.(err.message || 'Frame upload failed', 'error');
    } finally {
      setUploadingStatus('');
      setFrameUploadProgress(null);
    }
  };

  const scrubPreview = (val) => {
    if (form.spin360Mode === 'frames') {
      setTestFrameIdx(Math.max(0, Math.min(frames.length - 1, Math.round(val))));
    } else if (videoPreviewRef.current) {
      videoPreviewRef.current.pause();
      setIsVideoPlaying(false);
      videoPreviewRef.current.currentTime = Number(val);
      setTestVideoTime(Number(val));
    }
  };

  const togglePlayPreview = () => {
    const vid = videoPreviewRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsVideoPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsVideoPlaying(false);
    }
  };

  const captureVideoSnapshot = () => {
    if (form.spin360Mode === 'frames') {
      return testFrameUrls[testFrameIdx] || '';
    }
    const vid = videoPreviewRef.current;
    if (!vid || vid.videoWidth === 0 || vid.videoHeight === 0) return '';
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = Math.round((vid.videoHeight / vid.videoWidth) * 320) || 180;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.8);
    } catch {
      return '';
    }
  };

  // One-click Front / Side / Rear selector directly from the uploaded video or frames
  const captureAngleFromMedia = (angleKey, defaultTitle) => {
    const isFrames = form.spin360Mode === 'frames';
    const unit = isFrames ? 'frame' : 'seconds';
    const position = isFrames ? testFrameIdx + 1 : Number(testVideoTime.toFixed(1));
    const snapshot = captureVideoSnapshot();

    if (snapshot) {
      setAngleSnapshots((prev) => ({ ...prev, [angleKey]: snapshot }));
    }

    setForm((prev) => {
      const existingList = prev.specCallouts || [];
      const existingIdx = existingList.findIndex(
        (c) => (c.angleLabel || '').toLowerCase() === angleKey.toLowerCase()
      );
      const updatedEntry =
        existingIdx >= 0
          ? {
              ...existingList[existingIdx],
              frameOrTime: position,
              unit,
            }
          : {
              id: `callout-${angleKey.toLowerCase()}-${Date.now()}`,
              frameOrTime: position,
              unit,
              angleLabel: angleKey,
              title: defaultTitle,
              description: `${angleKey} showcase perspective captured from 360° media.`,
            };

      const nextList =
        existingIdx >= 0
          ? existingList.map((item, i) => (i === existingIdx ? updatedEntry : item))
          : [...existingList, updatedEntry];

      nextList.sort((a, b) => (Number(a.frameOrTime) || 0) - (Number(b.frameOrTime) || 0));
      return { ...prev, specCallouts: nextList };
    });

    onNotify?.(
      `${angleKey} angle captured at ${isFrames ? `Frame ${position}` : `${position}s`}`,
      'success'
    );
  };

  const updateAngleText = (angleKey, field, value) => {
    setForm((prev) => ({
      ...prev,
      specCallouts: (prev.specCallouts || []).map((c) =>
        (c.angleLabel || '').toLowerCase() === angleKey.toLowerCase()
          ? { ...c, [field]: value }
          : c
      ),
    }));
  };

  const removeAngleFromMedia = (angleKey) => {
    setAngleSnapshots((prev) => {
      if (!prev[angleKey]) return prev;
      const next = { ...prev };
      delete next[angleKey];
      return next;
    });
    setForm((prev) => ({
      ...prev,
      specCallouts: (prev.specCallouts || []).filter(
        (c) => (c.angleLabel || '').toLowerCase() !== angleKey.toLowerCase()
      ),
    }));
    onNotify?.(`${angleKey} angle deleted`, 'info');
  };

  const clearPrimaryAngles = () => {
    const primaryKeys = new Set(PRIMARY_ANGLES.map((a) => a.key.toLowerCase()));
    setAngleSnapshots({});
    setForm((prev) => ({
      ...prev,
      specCallouts: (prev.specCallouts || []).filter(
        (c) => !primaryKeys.has((c.angleLabel || '').toLowerCase())
      ),
    }));
    onNotify?.('Cleared Front, Side & Rear angle selections', 'info');
  };

  const removeUploadedVideo = () => {
    setUnifiedVideoUrl('');
    setTestVideoTime(0);
    setIsVideoPlaying(false);
    onNotify?.('360° showcase video removed', 'info');
  };

  const addCustomCallout = () => {
    if (!calloutDraft.title.trim()) {
      onNotify?.('Enter a title for the spec callout.', 'error');
      return;
    }
    const item = {
      id: `callout-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      frameOrTime: Number(calloutDraft.frameOrTime) || 0,
      unit: calloutDraft.unit,
      angleLabel: calloutDraft.angleLabel || 'Interior',
      title: calloutDraft.title.trim(),
      description: calloutDraft.description.trim(),
    };
    setForm((prev) => ({
      ...prev,
      specCallouts: [...(prev.specCallouts || []), item].sort(
        (a, b) => (Number(a.frameOrTime) || 0) - (Number(b.frameOrTime) || 0)
      ),
    }));
    setCalloutDraft((p) => ({ ...p, title: '', description: '' }));
    onNotify?.('Spec callout added', 'success');
  };

  const removeCallout = (calloutId) => {
    setForm((prev) => ({
      ...prev,
      specCallouts: (prev.specCallouts || []).filter((c) => c.id !== calloutId),
    }));
  };

  return (
    <section className="nfs-card rounded-xl p-6 space-y-6">
      {/* Header + Unified Mode Switcher */}
      <div className="border-b border-white/10 pb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-display font-black italic uppercase tracking-[0.18em] text-[#00e5ff] flex items-center gap-2">
            <Video className="w-4 h-4 text-[#ff1379]" />
            <span>04 // 360° Showroom Video & Angle Selector</span>
          </h2>
          {uploadingStatus && (
            <span className="text-xs font-mono text-[#ff1379] animate-pulse">
              {uploadingStatus}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 bg-black/60 p-1 rounded border border-white/10">
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, spin360Mode: 'video' }))}
            className={`px-3 py-1 rounded text-[11px] font-display font-bold uppercase cursor-pointer ${
              form.spin360Mode !== 'frames'
                ? 'bg-[#ff1379] text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            360° Showcase Video
          </button>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, spin360Mode: 'frames' }))}
            className={`px-3 py-1 rounded text-[11px] font-display font-bold uppercase cursor-pointer ${
              form.spin360Mode === 'frames'
                ? 'bg-[#00e5ff] text-black'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Frame Sequence ({frames.length})
          </button>
        </div>
      </div>

      {/* UNIFIED VIDEO UPLOADER & INTERACTIVE PREVIEW */}
      {form.spin360Mode !== 'frames' && (
        <div className="p-4 rounded-xl bg-[#07090f] border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-mono text-gray-400">
              Upload one 360° / showcase video (MP4 or WebM) or link an external CDN URL.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateHeroSetting('muted', !heroSettings.muted)}
                className={`px-2.5 py-1 rounded border text-[10px] font-mono uppercase flex items-center gap-1 cursor-pointer ${
                  heroSettings.muted
                    ? 'border-[#00e5ff]/40 bg-[#00e5ff]/10 text-[#00e5ff]'
                    : 'border-white/10 text-gray-400'
                }`}
              >
                {heroSettings.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                {heroSettings.muted ? 'Muted' : 'Sound On'}
              </button>
              <button
                type="button"
                onClick={() => updateHeroSetting('loop', !heroSettings.loop)}
                className={`px-2.5 py-1 rounded border text-[10px] font-mono uppercase flex items-center gap-1 cursor-pointer ${
                  heroSettings.loop
                    ? 'border-[#ff1379]/40 bg-[#ff1379]/10 text-[#ff3b91]'
                    : 'border-white/10 text-gray-400'
                }`}
              >
                <Repeat className="w-3 h-3" />
                {heroSettings.loop ? 'Loop: ON' : 'Loop: OFF'}
              </button>
              <button
                type="button"
                onClick={() => updateHeroSetting('autoplay', !heroSettings.autoplay)}
                className={`px-2.5 py-1 rounded border text-[10px] font-mono uppercase flex items-center gap-1 cursor-pointer ${
                  heroSettings.autoplay
                    ? 'border-[#22c55e]/40 bg-[#22c55e]/10 text-[#4ade80]'
                    : 'border-white/10 text-gray-400'
                }`}
              >
                <Play className="w-3 h-3" />
                {heroSettings.autoplay ? 'Autoplay' : 'Manual'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setVideoDragActive(true);
                }}
                onDragLeave={() => setVideoDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setVideoDragActive(false);
                  handleVideoUpload(e.dataTransfer.files?.[0]);
                }}
                onClick={() => videoInputRef.current?.click()}
                className={`rounded-lg border-2 border-dashed p-4 text-center cursor-pointer transition-all ${
                  videoDragActive
                    ? 'border-[#ff1379] bg-[#ff1379]/10'
                    : 'border-white/15 bg-[#050608] hover:border-[#00e5ff]/50'
                }`}
              >
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={(e) => handleVideoUpload(e.target.files?.[0])}
                  className="hidden"
                />
                <Upload className="w-5 h-5 text-[#00e5ff] mx-auto mb-1" />
                <div className="text-xs font-display font-bold uppercase text-white">
                  Drop 360° Showcase Video (MP4 / WebM) or Click to Browse
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={activeVideoRaw}
                  onChange={(e) => setUnifiedVideoUrl(e.target.value)}
                  placeholder="Or paste video URL (/images/defender/defender-360.mp4 or https://...)"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#050608] border border-white/10 text-xs font-mono text-white focus:border-[#ff1379] focus:outline-none"
                />
                {activeVideoRaw && (
                  <button
                    type="button"
                    onClick={removeUploadedVideo}
                    className="px-3 py-2 rounded-lg bg-[#ff2800]/10 border border-[#ff2800]/40 hover:bg-[#ff2800] text-[#ff6b52] hover:text-white text-xs font-display font-bold uppercase tracking-wider cursor-pointer transition-colors flex items-center gap-1 shrink-0"
                    title="Delete uploaded video"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              {/* Custom Poster Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-display font-bold uppercase tracking-wider text-gray-400">
                  <span>Custom Poster Frame</span>
                  <button
                    type="button"
                    onClick={() => posterInputRef.current?.click()}
                    className="text-[#00e5ff] hover:underline cursor-pointer"
                  >
                    Upload Poster
                  </button>
                  <input
                    ref={posterInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePosterUpload(e.target.files?.[0])}
                    className="hidden"
                  />
                </div>
                <input
                  type="text"
                  value={heroSettings.poster || ''}
                  onChange={(e) => updateHeroSetting('poster', e.target.value)}
                  placeholder="Poster URL (defaults to cover photo)"
                  className="w-full px-3 py-1.5 rounded bg-[#050608] border border-white/10 text-[11px] font-mono text-gray-200 focus:border-[#00e5ff] focus:outline-none"
                />
              </div>
            </div>

            {/* Live Video Player + Scrubber */}
            <div className="space-y-2.5">
              <div className="relative aspect-video rounded-lg overflow-hidden bg-black border border-white/10 flex items-center justify-center">
                {resolvedVideo ? (
                  <>
                    <video
                      ref={videoPreviewRef}
                      key={resolvedVideo}
                      src={resolvedVideo}
                      poster={resolvedPoster}
                      loop={heroSettings.loop}
                      muted={heroSettings.muted}
                      playsInline
                      crossOrigin="anonymous"
                      onLoadedMetadata={(e) =>
                        setTestVideoDuration(e.currentTarget.duration || 6)
                      }
                      onTimeUpdate={(e) =>
                        setTestVideoTime(e.currentTarget.currentTime || 0)
                      }
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={togglePlayPreview}
                      className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded bg-black/80 border border-white/20 text-[10px] font-display font-bold uppercase text-white flex items-center gap-1 cursor-pointer"
                    >
                      {isVideoPlaying ? (
                        <>
                          <Pause className="w-3 h-3 text-[#ff1379]" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 text-[#00e5ff]" /> Play
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <span className="text-xs font-mono text-gray-600">
                    NO 360° VIDEO LOADED
                  </span>
                )}
              </div>

              {resolvedVideo && (
                <div className="p-2.5 rounded-lg bg-[#050608] border border-white/10 space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-gray-400">
                    <span>SCRUB VIDEO TO SELECT FRONT / SIDE / REAR</span>
                    <span className="text-[#00e5ff] font-bold">
                      {testVideoTime.toFixed(1)}s / {testVideoDuration.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={testVideoDuration || 6}
                    step={0.05}
                    value={testVideoTime}
                    onChange={(e) => scrubPreview(Number(e.target.value))}
                    className="w-full accent-[#ff1379] cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORDERED IMAGE FRAME SEQUENCE BUILDER */}
      {form.spin360Mode === 'frames' && (
        <div className="p-4 rounded-xl bg-[#07090f] border border-white/10 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setFramesDragActive(true);
            }}
            onDragLeave={() => setFramesDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setFramesDragActive(false);
              handleFramesDrop(e.dataTransfer.files);
            }}
            onClick={() => framesInputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-all ${
              framesDragActive
                ? 'border-[#00e5ff] bg-[#00e5ff]/10'
                : 'border-white/15 bg-[#050608] hover:border-[#00e5ff]/50'
            }`}
          >
            <input
              ref={framesInputRef}
              type="file"
              multiple
              accept="image/png,image/webp,image/jpeg"
              onChange={(e) => handleFramesDrop(e.target.files)}
              className="hidden"
            />
            <Layers className="w-6 h-6 text-[#00e5ff] mx-auto mb-1.5" />
            <div className="text-xs font-display font-bold uppercase tracking-wider text-white">
              Drop Ordered Numbered Frames (frame_001.webp – frame_060.webp)
            </div>
            <p className="text-[11px] font-mono text-gray-400 mt-0.5">
              Automatically sorted by filename • PNG, WebP, or JPG supported
            </p>
            {frameUploadProgress && (
              <div className="mt-3 max-w-xs mx-auto">
                <div className="text-[10px] font-mono text-[#00e5ff] mb-1">
                  Uploading {frameUploadProgress.done} / {frameUploadProgress.total} frames...
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#00e5ff]"
                    style={{
                      width: `${Math.round(
                        (frameUploadProgress.done / frameUploadProgress.total) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {frames.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="aspect-video rounded-lg overflow-hidden bg-black border border-white/10 flex items-center justify-center">
                {testFrameUrls[testFrameIdx] ? (
                  <img
                    src={testFrameUrls[testFrameIdx]}
                    alt={`Frame ${testFrameIdx + 1}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-mono text-gray-500">LOADING FRAME...</span>
                )}
              </div>

              <div className="space-y-3 p-4 rounded-lg bg-[#050608] border border-white/10">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-gray-300">
                    SCRUB FRAMES ({frames.length} TOTAL)
                  </span>
                  <span className="text-[#00e5ff] font-bold">
                    FRAME {testFrameIdx + 1} / {frames.length}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, frames.length - 1)}
                  step={1}
                  value={testFrameIdx}
                  onChange={(e) => scrubPreview(Number(e.target.value))}
                  className="w-full accent-[#00e5ff] cursor-pointer"
                />
                <div className="text-[10px] font-mono text-gray-500 truncate">
                  File: {frames[testFrameIdx]?.filename || 'frame'}
                </div>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, frameSequence: [] }))}
                  className="px-3 py-1.5 rounded border border-[#ff2800]/40 text-[#ff6b52] hover:bg-[#ff2800]/10 text-[11px] font-display font-bold uppercase cursor-pointer"
                >
                  Clear Frame Sequence
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SELECT FRONT / SIDE / REAR ANGLES DIRECTLY FROM UPLOADED VIDEO / FRAMES */}
      <div className="p-4 rounded-xl bg-[#07090f] border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-display font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#ff1379]" />
              <span>Select Front, Side & Rear Angles from Uploaded Video</span>
            </h3>
            <p className="text-[11px] font-mono text-gray-400">
              Scrub the video above to each angle and click its capture button below.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {PRIMARY_ANGLES.some(({ key }) =>
              callouts.some(
                (c) => (c.angleLabel || '').toLowerCase() === key.toLowerCase()
              )
            ) && (
              <button
                type="button"
                onClick={clearPrimaryAngles}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#ff2800]/10 border border-[#ff2800]/30 hover:bg-[#ff2800] text-[#ff6b52] hover:text-white text-[10px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors"
                title="Delete all captured Front, Side & Rear angles"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear Angles</span>
              </button>
            )}
            <span className="text-[10px] font-mono text-[#00e5ff]">
              CURRENT:{' '}
              {form.spin360Mode === 'frames'
                ? `FRAME ${testFrameIdx + 1}`
                : `${testVideoTime.toFixed(1)}s`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PRIMARY_ANGLES.map(({ key, defaultTitle }) => {
            const matched = callouts.find(
              (c) => (c.angleLabel || '').toLowerCase() === key.toLowerCase()
            );
            const snap = angleSnapshots[key];

            return (
              <div
                key={key}
                className={`rounded-lg bg-[#050608] border p-3 space-y-2.5 ${
                  matched ? 'border-[#00e5ff]/40' : 'border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-black italic uppercase tracking-wider text-white flex items-center gap-1.5">
                    {matched && <CheckCircle2 className="w-3.5 h-3.5 text-[#00e5ff]" />}
                    {key} Angle
                  </span>
                  {matched ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          scrubPreview(
                            matched.unit === 'frame'
                              ? Math.max(0, Number(matched.frameOrTime) - 1)
                              : Number(matched.frameOrTime)
                          )
                        }
                        className="px-2 py-0.5 rounded bg-[#00e5ff]/15 border border-[#00e5ff]/40 text-[#00e5ff] text-[10px] font-mono cursor-pointer"
                        title="Jump preview to this angle"
                      >
                        {matched.unit === 'frame'
                          ? `Frame ${matched.frameOrTime}`
                          : `${matched.frameOrTime}s`}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAngleFromMedia(key)}
                        className="p-1 rounded bg-[#ff2800]/10 border border-[#ff2800]/30 text-[#ff6b52] hover:bg-[#ff2800] hover:text-white cursor-pointer transition-colors"
                        title={`Delete ${key} angle`}
                        aria-label={`Delete ${key} angle`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] font-mono text-gray-500">Not set</span>
                  )}
                </div>

                {snap && (
                  <div className="aspect-video rounded overflow-hidden bg-black border border-white/10">
                    <img src={snap} alt={`${key} preview`} className="w-full h-full object-contain" />
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => captureAngleFromMedia(key, defaultTitle)}
                    className="flex-1 py-2 px-3 rounded bg-[#ff1379]/15 border border-[#ff1379]/40 hover:bg-[#ff1379] text-white text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    {matched ? `Update ${key} at Current` : `Set ${key} from Current`}
                  </button>
                  {matched && (
                    <button
                      type="button"
                      onClick={() => removeAngleFromMedia(key)}
                      className="py-2 px-2.5 rounded bg-[#ff2800]/10 border border-[#ff2800]/40 hover:bg-[#ff2800] text-[#ff6b52] hover:text-white text-[11px] font-display font-bold uppercase tracking-wider cursor-pointer transition-colors flex items-center gap-1 shrink-0"
                      title={`Delete ${key} angle`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                {matched && (
                  <div className="space-y-1.5 pt-1">
                    <input
                      type="text"
                      value={matched.title}
                      onChange={(e) => updateAngleText(key, 'title', e.target.value)}
                      placeholder={`${key} callout title`}
                      className="w-full px-2.5 py-1.5 rounded bg-[#0a0d14] border border-white/10 text-[11px] text-white focus:border-[#00e5ff] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={matched.description || ''}
                      onChange={(e) => updateAngleText(key, 'description', e.target.value)}
                      placeholder="Short spec description..."
                      className="w-full px-2.5 py-1.5 rounded bg-[#0a0d14] border border-white/10 text-[11px] text-gray-300 focus:border-[#00e5ff] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ADDITIONAL SPEC CALLOUTS (INTERIOR / ENGINE / CUSTOM) */}
      <div className="p-4 rounded-xl bg-[#07090f] border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#00e5ff]" />
            <span>Additional Spec Callouts (Interior / Engine / Chapters)</span>
          </h3>
          <button
            type="button"
            onClick={() =>
              setCalloutDraft((p) => ({
                ...p,
                unit: form.spin360Mode === 'frames' ? 'frame' : 'seconds',
                frameOrTime:
                  form.spin360Mode === 'frames'
                    ? testFrameIdx + 1
                    : Number(testVideoTime.toFixed(1)),
              }))
            }
            className="px-2.5 py-1 rounded bg-white/5 border border-white/15 text-[#00e5ff] text-[10px] font-mono uppercase cursor-pointer"
          >
            Use Current Scrubber
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-mono uppercase text-gray-400 mb-1">
              {calloutDraft.unit === 'frame' ? 'Frame #' : 'Time (sec)'}
            </label>
            <input
              type="number"
              step={calloutDraft.unit === 'frame' ? '1' : '0.1'}
              min={0}
              value={calloutDraft.frameOrTime}
              onChange={(e) =>
                setCalloutDraft((p) => ({ ...p, frameOrTime: e.target.value }))
              }
              className="w-full px-2.5 py-2 rounded bg-[#050608] border border-white/10 text-xs font-mono text-white focus:border-[#00e5ff] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[10px] font-mono uppercase text-gray-400 mb-1">
              Angle
            </label>
            <select
              value={calloutDraft.angleLabel}
              onChange={(e) =>
                setCalloutDraft((p) => ({ ...p, angleLabel: e.target.value }))
              }
              className="w-full px-2.5 py-2 rounded bg-[#050608] border border-white/10 text-xs text-white focus:border-[#00e5ff] focus:outline-none"
            >
              {CALLOUT_ANGLES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[10px] font-mono uppercase text-gray-400 mb-1">
              Callout Title
            </label>
            <input
              type="text"
              value={calloutDraft.title}
              onChange={(e) =>
                setCalloutDraft((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="Carbon-Ceramic Brakes"
              className="w-full px-2.5 py-2 rounded bg-[#050608] border border-white/10 text-xs text-white focus:border-[#ff1379] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-[10px] font-mono uppercase text-gray-400 mb-1">
              Short Spec Description
            </label>
            <input
              type="text"
              value={calloutDraft.description}
              onChange={(e) =>
                setCalloutDraft((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="10-piston front calipers with drilled rotors..."
              className="w-full px-2.5 py-2 rounded bg-[#050608] border border-white/10 text-xs text-white focus:border-[#ff1379] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-1">
            <button
              type="button"
              onClick={addCustomCallout}
              className="w-full py-2 px-3 rounded bg-[#ff1379] hover:bg-[#ff2a85] text-white text-xs font-display font-bold uppercase flex items-center justify-center cursor-pointer"
              title="Add Callout"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {callouts.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {callouts.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#050608] border border-white/10"
              >
                <div
                  onClick={() =>
                    scrubPreview(
                      c.unit === 'frame'
                        ? Math.max(0, Number(c.frameOrTime) - 1)
                        : Number(c.frameOrTime)
                    )
                  }
                  className="flex items-center gap-3 min-w-0 cursor-pointer"
                >
                  <span className="px-2 py-0.5 rounded bg-[#00e5ff]/10 border border-[#00e5ff]/30 text-[#00e5ff] text-[10px] font-mono shrink-0">
                    {c.unit === 'frame' ? `Frame ${c.frameOrTime}` : `${c.frameOrTime}s`} • {c.angleLabel}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-display font-bold uppercase text-white truncate">
                      {c.title}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeCallout(c.id)}
                  className="p-1 text-gray-500 hover:text-[#ff6b52] cursor-pointer shrink-0"
                  title="Remove callout"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
