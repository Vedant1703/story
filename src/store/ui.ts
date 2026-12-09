// UI store: rendering tier and overlay state. Not persisted.
import { create } from "zustand";
import { isLowerTier, type Tier } from "@/src/lib/tier";

export interface UiState {
  /** Rendering tier; null until detected (T2.1). */
  tier: Tier | null;
  /** The tier was forced with ?tier=: the frame-rate monitor leaves it alone. */
  tierForced: boolean;
  mapOpen: boolean;
  /** Id of the open fact card (milestone stone, town interest), if any. */
  openCard: string | null;
}

export interface UiActions {
  /** Initial detection or a `?tier=` override (forced): sets any tier. */
  setTier(tier: Tier, forced?: boolean): void;
  /** Runtime monitor (FR-T2): only ever lowers the tier, never raises it. */
  downgradeTier(tier: Tier): void;
  setMapOpen(open: boolean): void;
  toggleMap(): void;
  showCard(id: string): void;
  closeCard(): void;
}

export const useUiStore = create<UiState & UiActions>()((set, get) => ({
  tier: null,
  tierForced: false,
  mapOpen: false,
  openCard: null,
  setTier: (tier, forced = false) => set({ tier, tierForced: forced }),
  downgradeTier(tier) {
    const current = get().tier;
    if (current === null || isLowerTier(tier, current)) set({ tier });
  },
  setMapOpen: (mapOpen) => set({ mapOpen }),
  toggleMap: () => set({ mapOpen: !get().mapOpen }),
  showCard: (id) => set({ openCard: id }),
  closeCard: () => set({ openCard: null }),
}));

export const useTier = () => useUiStore((s) => s.tier);
export const useMapOpen = () => useUiStore((s) => s.mapOpen);
export const useOpenCard = () => useUiStore((s) => s.openCard);
