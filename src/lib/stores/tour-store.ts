'use client';

import { create } from 'zustand';
import { TOUR_STEPS, TOUR_STORAGE_KEY } from '@/lib/tour-steps';

interface TourPersist {
  completed: boolean;
  dontShowAgain: boolean;
}

function loadPersist(): TourPersist {
  if (typeof window === 'undefined') {
    return { completed: false, dontShowAgain: false };
  }
  try {
    const raw = localStorage.getItem(TOUR_STORAGE_KEY);
    if (!raw) return { completed: false, dontShowAgain: false };
    return { completed: false, dontShowAgain: false, ...JSON.parse(raw) };
  } catch {
    return { completed: false, dontShowAgain: false };
  }
}

function savePersist(data: TourPersist) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(data));
}

interface TourState {
  active: boolean;
  stepIndex: number;
  completed: boolean;
  dontShowAgain: boolean;
  hydrated: boolean;
  hydrate: () => void;
  startTour: () => void;
  next: () => void;
  prev: () => void;
  skip: () => void;
  finish: () => void;
  setDontShowAgain: (v: boolean) => void;
  goToStep: (index: number) => void;
  resetTourPrefs: () => void;
}

export const useTourStore = create<TourState>((set, get) => ({
  active: false,
  stepIndex: 0,
  completed: false,
  dontShowAgain: false,
  hydrated: false,

  hydrate: () => {
    const p = loadPersist();
    set({
      completed: p.completed,
      dontShowAgain: p.dontShowAgain,
      hydrated: true,
    });
  },

  startTour: () => {
    set({ active: true, stepIndex: 0 });
  },

  next: () => {
    const { stepIndex } = get();
    if (stepIndex >= TOUR_STEPS.length - 1) {
      get().finish();
      return;
    }
    set({ stepIndex: stepIndex + 1 });
  },

  prev: () => {
    const { stepIndex } = get();
    if (stepIndex <= 0) return;
    set({ stepIndex: stepIndex - 1 });
  },

  skip: () => {
    const { dontShowAgain } = get();
    savePersist({ completed: true, dontShowAgain });
    set({ active: false, completed: true });
  },

  finish: () => {
    const { dontShowAgain } = get();
    savePersist({ completed: true, dontShowAgain });
    set({ active: false, completed: true, stepIndex: 0 });
  },

  setDontShowAgain: (v) => {
    const { completed } = get();
    savePersist({ completed, dontShowAgain: v });
    set({ dontShowAgain: v });
  },

  goToStep: (index) => {
    if (index < 0 || index >= TOUR_STEPS.length) return;
    set({ stepIndex: index, active: true });
  },

  resetTourPrefs: () => {
    savePersist({ completed: false, dontShowAgain: false });
    set({ completed: false, dontShowAgain: false, stepIndex: 0, active: false });
  },
}));
