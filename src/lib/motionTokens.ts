import { useReducedMotion } from 'motion/react';

export const motionTokens = {
  duration: {
    fast: 0.18,
    normal: 0.35,
    slow: 0.6,
  },
  easing: {
    smooth: [0.22, 1, 0.36, 1] as [number, number, number, number],
    sharp: [0.4, 0, 0.2, 1] as [number, number, number, number],
  },
  distance: {
    sm: 8,
    md: 16,
    lg: 24,
  },
} as const;

interface NavigatorWithMemory extends Navigator {
  deviceMemory?: number;
}

function detectLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithMemory;
  const lowMemory = nav.deviceMemory !== undefined && nav.deviceMemory <= 2;
  const lowCores = nav.deviceMemory === undefined && navigator.hardwareConcurrency <= 4;
  return lowMemory || lowCores;
}

/**
 * Adapts motion durations and displacement for user accessibility preferences
 * (`prefers-reduced-motion`) and constrained client hardware.
 */
export function useMotionConfig() {
  const prefersReduced = useReducedMotion() ?? false;
  const isLowEnd = detectLowEndDevice();

  return {
    prefersReduced,
    isLowEnd,
    fast: prefersReduced ? 0.01 : isLowEnd ? 0.12 : motionTokens.duration.fast,
    normal: prefersReduced ? 0.01 : isLowEnd ? 0.2 : motionTokens.duration.normal,
    slideOffset: prefersReduced ? 0 : motionTokens.distance.sm,
    drawerOffset: prefersReduced ? 0 : 28,
  };
}
