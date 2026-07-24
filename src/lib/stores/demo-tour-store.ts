'use client';

import { create } from 'zustand';
import { DEMO_STEPS, DEMO_TOUR_STORAGE_KEY } from '@/lib/demo-tour';

interface Persist {
  completed: boolean;
  dontShowAgain: boolean;
}

function load(): Persist {
  if (typeof window === 'undefined') return { completed: false, dontShowAgain: false };
  try {
    const raw = localStorage.getItem(DEMO_TOUR_STORAGE_KEY);
    if (!raw) return { completed: false, dontShowAgain: false };
    return { completed: false, dontShowAgain: false, ...JSON.parse(raw) };
  } catch {
    return { completed: false, dontShowAgain: false };
  }
}

function save(p: Persist) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DEMO_TOUR_STORAGE_KEY, JSON.stringify(p));
}

interface DemoTourState {
  active: boolean;
  stepIndex: number;
  completed: boolean;
  dontShowAgain: boolean;
  hydrated: boolean;
  busy: boolean;
  hydrate: () => void;
  startDemo: () => void;
  next: () => void;
  skip: () => void;
  finish: () => void;
  setBusy: (v: boolean) => void;
  setDontShowAgain: (v: boolean) => void;
}

export const useDemoTourStore = create<DemoTourState>((set, get) => ({
  active: false,
  stepIndex: 0,
  completed: false,
  dontShowAgain: false,
  hydrated: false,
  busy: false,

  hydrate: () => {
    const p = load();
    set({ completed: p.completed, dontShowAgain: p.dontShowAgain, hydrated: true });
  },

  startDemo: () => set({ active: true, stepIndex: 0, busy: false }),

  next: () => {
    const { stepIndex } = get();
    if (stepIndex >= DEMO_STEPS.length - 1) {
      get().finish();
      return;
    }
    set({ stepIndex: stepIndex + 1 });
  },

  skip: () => {
    const { dontShowAgain } = get();
    save({ completed: true, dontShowAgain });
    set({ active: false, completed: true, busy: false });
  },

  finish: () => {
    const { dontShowAgain } = get();
    save({ completed: true, dontShowAgain });
    set({ active: false, completed: true, stepIndex: 0, busy: false });
  },

  setBusy: (v) => set({ busy: v }),

  setDontShowAgain: (v) => {
    const { completed } = get();
    save({ completed, dontShowAgain: v });
    set({ dontShowAgain: v });
  },
}));
