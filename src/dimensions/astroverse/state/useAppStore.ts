import { create } from 'zustand';
import { BodyId, CELESTIAL_BODIES } from '../data/bodies';

export type ExploreMode = 'linear' | 'orbit';
export type DrawerSize = 'default' | 'expanded' | 'compact';

interface AppState {
  selectedBodyId: BodyId | null;
  exploreMode: ExploreMode;
  speed: number;
  guidesVisible: boolean;
  drawerSize: DrawerSize;
  isWarping: boolean;
  warpProgress: number;
  selectBody: (id: BodyId | null) => void;
  stepBody: (delta: -1 | 1) => void;
  setExploreMode: (mode: ExploreMode) => void;
  setSpeed: (speed: number) => void;
  toggleGuides: () => void;
  cycleDrawerSize: () => void;
  setWarpState: (isWarping: boolean, progress?: number) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  selectedBodyId: 'station',
  exploreMode: 'linear',
  speed: 1,
  guidesVisible: true,
  drawerSize: 'default',
  isWarping: false,
  warpProgress: 0,

  selectBody: (id) => set({ selectedBodyId: id }),

  stepBody: (delta) => {
    const { selectedBodyId } = get();
    if (!selectedBodyId) {
      if (delta === 1) set({ selectedBodyId: CELESTIAL_BODIES[0].id });
      return;
    }
    const idx = CELESTIAL_BODIES.findIndex((b) => b.id === selectedBodyId);
    const nextIdx = Math.min(CELESTIAL_BODIES.length - 1, Math.max(0, idx + delta));
    set({ selectedBodyId: CELESTIAL_BODIES[nextIdx].id });
  },

  setExploreMode: (exploreMode) => set({ exploreMode }),
  setSpeed: (speed) => set({ speed }),
  toggleGuides: () => set((s) => ({ guidesVisible: !s.guidesVisible })),

  cycleDrawerSize: () =>
    set((s) => ({
      drawerSize:
        s.drawerSize === 'default'
          ? 'expanded'
          : s.drawerSize === 'expanded'
            ? 'compact'
            : 'default',
    })),

  setWarpState: (isWarping, progress = 0) =>
    set({ isWarping, warpProgress: progress }),
}));