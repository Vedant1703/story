// Audio store (FR-A1, FR-A3): sound is OFF by default; the choice persists in localStorage.
// `unlocked` (the browser allowed audio after a user gesture) is per visit and never persisted.
// Hydration is manual (StoreHydration) so server HTML and the first client render match.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface AudioState {
  enabled: boolean;
  unlocked: boolean;
}

export interface AudioActions {
  setEnabled(enabled: boolean): void;
  toggle(): void;
  markUnlocked(): void;
}

export const AUDIO_STORAGE_KEY = "switchbacks:audio";

export const useAudioStore = create<AudioState & AudioActions>()(
  persist(
    (set, get) => ({
      enabled: false,
      unlocked: false,
      setEnabled: (enabled) => set({ enabled }),
      toggle: () => set({ enabled: !get().enabled }),
      markUnlocked: () => set({ unlocked: true }),
    }),
    {
      name: AUDIO_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ enabled: s.enabled }),
      skipHydration: true,
    },
  ),
);

export const useSoundEnabled = () => useAudioStore((s) => s.enabled);
export const useAudioUnlocked = () => useAudioStore((s) => s.unlocked);
