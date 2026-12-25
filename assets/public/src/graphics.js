
// Performance-focused graphics configuration.
// Keeps the original ConfigDB structure and saved-settings system.

import { touchFirst } from './device.js';

const SAVED = 'bbr.graphics';

// PC defaults remain unchanged.
const PC = {
  displayScale: 1,
  shadowDetail: 0.7071,
  safeZone: 1,
  flipInterval: 1,
  shaderLod: 0,
  sceneComplexity: 2,
  lowModelLod: false,
  lowTextureLod: false,
  waterReflection: true,
  waterNormalMap: true,
  waterDetail: 1,
  waterWakes: true,
  lensWater: true,
  radialBlur: true,
  colorCorrection: true,
  ssao: false,
};

// Performance profile for regular Android devices.
const PHONE = {
  displayScale: 0.6,
  shadowDetail: 0.5,
  flipInterval: 1,

  shaderLod: 2,
  sceneComplexity: 1,

  lowModelLod: true,
  lowTextureLod: true,

  waterReflection: false,
  waterNormalMap: false,
  waterDetail: 0.5,
  waterWakes: false,

  lensWater: false,
  radialBlur: false,
  colorCorrection: false,
  ssao: false,
};

// Aggressive profile for low-end Android devices. Render at 30 FPS to reduce
// sustained CPU/GPU load and heat; input polling remains at the display refresh rate.
const LOW_END_PHONE = {
  displayScale: 0.5,
  shadowDetail: 0.5,
  flipInterval: 2,

  shaderLod: 2,
  sceneComplexity: 0,

  lowModelLod: true,
  lowTextureLod: true,

  waterReflection: false,
  waterNormalMap: false,
  waterDetail: 0.5,
  waterWakes: false,

  lensWater: false,
  radialBlur: false,
  colorCorrection: false,
  ssao: false,
};

// Detect lower-memory and lower-core devices.
const lowEnd =
  (navigator.deviceMemory ?? 8) <= 2 ||
  (navigator.hardwareConcurrency ?? 8) <= 4;

export const DEFAULTS = touchFirst
  ? { ...PC, ...(lowEnd ? LOW_END_PHONE : PHONE) }
  : PC;

const RANGES = {
  displayScale: [0.5, 1],
  shadowDetail: [0.5, 1],
  safeZone: [0.9, 1],
  flipInterval: [1, 2],
  shaderLod: [0, 2],
  sceneComplexity: [0, 2],
  waterDetail: [0.5, 1],
};

// Settings groups used by the graphics menus.
export const GROUPS = {
  graphics: ['displayScale'],

  advanced: [
    'shadowDetail',
    'waterNormalMap',
    'waterDetail',
    'waterReflection',
    'waterWakes',
    'lensWater',
    'radialBlur',
    'colorCorrection',
    'ssao',
    'lowModelLod',
    'lowTextureLod',
    'shaderLod',
    'flipInterval',
    'sceneComplexity'
  ],
};

const values = load();
const listeners = new Set();

export function get(key) {
  return values[key];
}

export function set(key, value) {
  if (values[key] === value) return;

  values[key] = value;

  try {
    localStorage.setItem(SAVED, JSON.stringify(values));
  } catch {
    // Storage unavailable: settings remain until the page closes.
  }

  for (const listener of listeners) {
    listener(key, value);
  }
}

export function restoreDefaults(group) {
  const keys = GROUPS[group];

  if (!keys) return;

  for (const key of keys) {
    set(key, DEFAULTS[key]);
  }
}

/** Calls listener(key, value) after every change. */
export function onChange(listener) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

function load() {
  let saved = {};

  try {
    saved = JSON.parse(localStorage.getItem(SAVED)) ?? {};
  } catch {
    // Nothing saved.
  }

  const out = { ...DEFAULTS };

  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const value = saved[key];

    if (
      typeof value !== typeof fallback ||
      (typeof value === 'number' && !Number.isFinite(value))
    ) {
      continue;
    }

    const [min, max] = RANGES[key] ?? [];

    out[key] = min === undefined
      ? value
      : Math.min(Math.max(value, min), max);
  }

  return out;
}
