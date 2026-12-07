import { create } from 'zustand';

export type LaunchPhase = 'idle' | 'launching' | 'arrived';

interface LaunchState {
  phase: LaunchPhase;
  progress: number; // 0 to 1
  triggerLaunch: () => void;
  setProgress: (p: number) => void;
  completeLaunch: () => void;
  resetLaunch: () => void;
}

export const useLaunchStore = create<LaunchState>((set, get) => ({
  phase: 'idle',
  progress: 0,

  triggerLaunch: () => {
    if (get().phase === 'launching') return;
    set({ phase: 'launching', progress: 0 });
  },

  setProgress: (progress) => set({ progress }),

  completeLaunch: () => set({ phase: 'arrived', progress: 1 }),

  resetLaunch: () => set({ phase: 'idle', progress: 0 }),
}));

// Helper function you can call from anywhere (onClick, async API response, timer, etc.)
export function launchEnduranceFromEarth() {
  window.dispatchEvent(new CustomEvent('astroverse:launch'));
}