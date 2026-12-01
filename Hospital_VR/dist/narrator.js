// High-quality character voice and narration system for Desktop & VR headsets.
// Uses pre-rendered natural human MP3 audio files with fallback streaming & synthesis.

import { VOICE_MANIFEST } from './voice-manifest.js?v=doctor-male-v1';

let activeUtterance = null;
let cancelCurrentSpeech = null;
let speechGeneration = 0;
let currentAudio = null;
let audioUnlocked = false;
let vrMode = false;
let activeAudioCtx = null;

function getSynthesis() {
  if (typeof window !== 'undefined' && window.speechSynthesis) return window.speechSynthesis;
  if (typeof globalThis !== 'undefined' && globalThis.speechSynthesis) return globalThis.speechSynthesis;
  return null;
}

function getUtteranceClass() {
  if (typeof window !== 'undefined' && window.SpeechSynthesisUtterance) return window.SpeechSynthesisUtterance;
  if (typeof globalThis !== 'undefined' && globalThis.SpeechSynthesisUtterance) return globalThis.SpeechSynthesisUtterance;
  return null;
}

export function getAudioContext() {
  if (!activeAudioCtx) {
    const C = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext))
           || (typeof globalThis !== 'undefined' && (globalThis.AudioContext || globalThis.webkitAudioContext));
    if (C) {
      try {
        activeAudioCtx = new C();
      } catch {}
    }
  }
  if (activeAudioCtx && activeAudioCtx.state === 'suspended') {
    activeAudioCtx.resume().catch(() => {});
  }
  return activeAudioCtx;
}

export function setVRMode(isVR) {
  vrMode = !!isVR;
  if (vrMode) unlockAudio();
}

export function isVRHeadset() {
  if (vrMode) return true;
  if (typeof navigator !== 'undefined' && /OculusBrowser|Quest|Pico|Vive|VR/i.test(navigator.userAgent || '')) return true;
  return false;
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  if (!audioUnlocked && typeof Audio !== 'undefined') {
    audioUnlocked = true;
    try {
      // Play a short silent buffer to unlock HTML5 media playback on mobile / Meta Quest Browser
      const silent = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAP//');
      silent.volume = 0.01;
      silent.play().then(() => {
        silent.pause();
      }).catch(() => {});
    } catch {}
  }

  const synth = getSynthesis();
  if (synth) {
    try {
      if (synth.paused) synth.resume();
    } catch {}
  }
}

export function playClickSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  try {
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1100, now);
    o.frequency.exponentialRampToValueAtTime(550, now + 0.045);
    g.gain.setValueAtTime(0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.05);
  } catch {}
}

export function playRoleChime(role = 'Technologist') {
  const ctx = getAudioContext();
  if (!ctx) return 0;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  try {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.28, now);
    master.connect(ctx.destination);

    if (role === 'Receptionist') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(659.25, now);
      g.gain.setValueAtTime(0.3, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.29);
      return 0.18;
    } else if (role === 'Doctor') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(523.25, now);
      g.gain.setValueAtTime(0.3, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.27);
      return 0.16;
    } else {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(587.33, now);
      g.gain.setValueAtTime(0.26, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.25);
      return 0.15;
    }
  } catch {
    return 0;
  }
}

// Prefer an actual male system voice at its natural pitch. No paid service required.
export function selectVoice(role) {
  const voices = (getSynthesis()?.getVoices() || []).filter(v => /^en(?:-|_)/i.test(v.lang));
  if (role !== 'Doctor') return voices[0] || null;
  const male = voices.filter(v => /\b(Guy|Ryan|Andrew|Christopher|David|Mark|Daniel|Alex|George|James|Arthur|Thomas|Ravi|Prabhat)\b|UK English Male/i.test(v.name));
  return male.sort((a,b) => Number(/Natural|Online/i.test(b.name))-Number(/Natural|Online/i.test(a.name)))[0] || null;
}

export function speakText(line, { role = 'Technologist', rate = 1.0, pitch = 1.0, onStart, onEnd } = {}) {
  return new Promise(resolve => {
    stopSpeech();
    const generation = speechGeneration;

    const synth = getSynthesis();
    const Utterance = getUtteranceClass();

    // In Node test harness (e.g. check-reception-ui.mjs), Audio is undefined and window.speechSynthesis is mocked.
    if (typeof Audio === 'undefined') {
      if (synth && Utterance) {
        const u = new Utterance(line);
        activeUtterance = u;
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          if (activeUtterance === u) activeUtterance = null;
          onEnd?.();
          resolve();
        };
        u.onstart = () => onStart?.();
        u.onend = finish;
        u.onerror = finish;
        try {
          synth.speak(u);
        } catch {
          finish();
        }
      } else {
        onStart?.();
        setTimeout(() => { onEnd?.(); resolve(); }, 50);
      }
      return;
    }

    // In Browser & VR Headset Runtime:
    // Look up pre-rendered human MP3 voice file
    const audioUrl = VOICE_MANIFEST[`${role}:${line}`]
                  || VOICE_MANIFEST[line]
                  || `/api/tts?role=${encodeURIComponent(role)}&text=${encodeURIComponent(line)}`;

    let settled = false;
    let safetyTimer = null;
    let fallbackTimer = null;
    let ownedAudio = null;
    const cleanup = () => {
      clearTimeout(safetyTimer);clearTimeout(fallbackTimer);
      if(ownedAudio){ownedAudio.onended=ownedAudio.onerror=ownedAudio.onplay=null;try{ownedAudio.pause();}catch{}}
      if(currentAudio===ownedAudio)currentAudio=null;
      if(cancelCurrentSpeech===cancel)cancelCurrentSpeech=null;
    };
    const cancel = () => {if(settled)return;settled=true;cleanup();resolve();};
    cancelCurrentSpeech=cancel;

    const finish = () => {
      if (settled || generation !== speechGeneration) return;
      settled = true;cleanup();onEnd?.();resolve();
    };

    const playRecording = () => {
    try {
      const audio = new Audio(audioUrl);
      ownedAudio = audio;currentAudio = audio;
      audio.volume = 1.0;
      if (rate && rate !== 1.0) {
        try { audio.playbackRate = rate; } catch {}
      }

      audio.onplay = () => {
        if(generation===speechGeneration&&!settled)onStart?.();
      };

      audio.onended = () => {
        finish();
      };

      audio.onerror = (e) => {
        if(settled||generation!==speechGeneration)return;
        console.warn('Voice audio file failed to load, falling back:', audioUrl, e);
        // Fallback to synth if available, otherwise timer
        if (synth && Utterance && !isVRHeadset()) {
          try {
            const u = new Utterance(line);
            activeUtterance = u;
            u.onstart = () => onStart?.();
            u.onend = finish;
            u.onerror = finish;
            synth.speak(u);
            return;
          } catch {}
        }
        fallbackTimer=setTimeout(finish, Math.max(1400, line.length * 40));
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          if(settled||generation!==speechGeneration)return;
          console.warn('Audio play() error:', err.message);
          // If autoplay prevented or device issue, fallback
          if (synth && Utterance && !isVRHeadset()) {
            try {
              const u = new Utterance(line);
              activeUtterance = u;
              u.onstart = () => onStart?.();
              u.onend = finish;
              u.onerror = finish;
              synth.speak(u);
              return;
            } catch {}
          }
          onStart?.();
          fallbackTimer=setTimeout(finish, Math.max(1400, line.length * 40));
        });
      }

      // Safety timeout in case audio stalls or browser glitches
      safetyTimer = setTimeout(finish, Math.max(8000, line.length * 150));
    } catch (err) {
      console.warn('Failed to initialize Audio element:', err);
      onStart?.();
      fallbackTimer=setTimeout(finish, Math.max(1200, line.length * 40));
    }
    };
    const voice = role === 'Doctor' && synth && Utterance ? selectVoice(role) : null;
    if (voice) {
      const u = new Utterance(line); activeUtterance = u;
      u.voice = voice; u.lang = voice.lang; u.rate = Math.min(1, rate); u.pitch = 1;
      let started = false, failed = false;
      const fallback = () => {
        if (settled || failed || generation !== speechGeneration) return;
        failed = true; clearTimeout(fallbackTimer); clearTimeout(safetyTimer);
        u.onstart = u.onend = u.onerror = null;
        if (activeUtterance === u) activeUtterance = null;
        try { synth.cancel(); } catch {}
        playRecording();
      };
      u.onstart = () => { if (!settled && generation === speechGeneration) { started = true; clearTimeout(fallbackTimer); onStart?.(); } };
      u.onend = finish; u.onerror = fallback;
      fallbackTimer = setTimeout(() => { if (!started) fallback(); }, 2500);
      safetyTimer = setTimeout(fallback, Math.max(10000, line.length * 180));
      try { synth.speak(u); } catch { fallback(); }
    } else playRecording();
  });
}

export function stopSpeech() {
  speechGeneration++;
  cancelCurrentSpeech?.();
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {}
    currentAudio = null;
  }
  const synth = getSynthesis();
  if (synth) {
    try {
      activeUtterance = null;
      synth.cancel();
    } catch {}
  }
}
