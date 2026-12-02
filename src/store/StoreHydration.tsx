"use client";

// Loads persisted store values (sound preference, collected stones) after the first render.
// Persisted stores use skipHydration so the server HTML and the first client render agree;
// reading localStorage during render would cause a hydration mismatch.
import { useEffect } from "react";
import { useAudioStore } from "./audio";
import { useCollectionStore } from "./collection";

export function StoreHydration() {
  useEffect(() => {
    void useAudioStore.persist.rehydrate();
    void useCollectionStore.persist.rehydrate();
  }, []);
  return null;
}
