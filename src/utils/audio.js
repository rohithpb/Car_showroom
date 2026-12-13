/**
 * Garage Atmosphere Audio Controller
 * Plays and loops the showroom atmosphere track (`/audio/atmosphere.mp3`)
 * controlled by the top navigation bar's ATMOSPHERE / AUDIO toggle button.
 */

const ATMOSPHERE_AUDIO_SRC = '/audio/atmosphere.mp3';
const TARGET_VOLUME = 0.55;

let audioEl = null;
let isPlaying = false;
let fadeTimer = null;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb(isPlaying);
    } catch {
      // Ignore subscriber errors
    }
  });
}

function clearFade() {
  if (fadeTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

function ensureAudioElement() {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!audioEl) {
    audioEl = new Audio(ATMOSPHERE_AUDIO_SRC);
    audioEl.loop = true;
    audioEl.preload = 'auto';
    audioEl.volume = 0;
    audioEl.addEventListener('pause', () => {
      if (isPlaying && audioEl && audioEl.paused) {
        isPlaying = false;
        notifyListeners();
      }
    });
    audioEl.addEventListener('play', () => {
      if (!isPlaying) {
        isPlaying = true;
        notifyListeners();
      }
    });
  }
  return audioEl;
}

export const isGarageAudioPlaying = () => isPlaying;

export const subscribeGarageAudio = (cb) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const initGarageAudio = () => {
  const el = ensureAudioElement();
  if (!el) return false;

  try {
    clearFade();
    el.volume = 0.05;
    const playPromise = el.play();
    isPlaying = true;
    notifyListeners();

    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          fadeTimer = window.setInterval(() => {
            if (!audioEl || !isPlaying) {
              clearFade();
              return;
            }
            const nextVol = Math.min(TARGET_VOLUME, audioEl.volume + 0.06);
            audioEl.volume = nextVol;
            if (nextVol >= TARGET_VOLUME) {
              clearFade();
            }
          }, 60);
        })
        .catch((err) => {
          console.warn('Atmosphere audio playback failed:', err);
          isPlaying = false;
          notifyListeners();
        });
    } else {
      el.volume = TARGET_VOLUME;
    }

    return true;
  } catch (err) {
    console.warn('Atmosphere audio could not be initialized:', err);
    isPlaying = false;
    notifyListeners();
    return false;
  }
};

export const muteGarageAudio = () => {
  clearFade();
  isPlaying = false;
  notifyListeners();

  if (audioEl) {
    try {
      audioEl.pause();
      return true;
    } catch {
      // Ignored
    }
  }
  return false;
};

export const toggleGarageAudio = () => {
  if (isPlaying) {
    muteGarageAudio();
    return false;
  }
  return initGarageAudio();
};
