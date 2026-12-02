// Collection store (FR-P1, FR-P2): milestone stones the visitor has flipped, persisted in
// localStorage. The total comes from content (stones.yaml), so it is passed in, not stored.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CollectionState {
  /** Collected stone ids, in the order they were collected. */
  collected: readonly string[];
}

export interface CollectionActions {
  /** Idempotent: collecting a stone twice changes nothing. */
  collect(id: string): void;
  reset(): void;
}

export const COLLECTION_STORAGE_KEY = "switchbacks:collection";

export const useCollectionStore = create<CollectionState & CollectionActions>()(
  persist(
    (set, get) => ({
      collected: [],
      collect(id) {
        const { collected } = get();
        if (collected.includes(id)) return;
        set({ collected: [...collected, id] });
      },
      reset: () => set({ collected: [] }),
    }),
    {
      name: COLLECTION_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ collected: s.collected }),
      skipHydration: true,
    },
  ),
);

/** True once every stone in `stoneIds` has been collected (reward unlocks, FR-P2). */
export const hasAll = (collected: readonly string[], stoneIds: readonly string[]) =>
  stoneIds.length > 0 && stoneIds.every((id) => collected.includes(id));

export const useCollectedCount = () => useCollectionStore((s) => s.collected.length);
export const useIsCollected = (id: string) => useCollectionStore((s) => s.collected.includes(id));
export const useHasAll = (stoneIds: readonly string[]) =>
  useCollectionStore((s) => hasAll(s.collected, stoneIds));
