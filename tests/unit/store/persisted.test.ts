// @vitest-environment happy-dom
// Persisted stores: what is written to localStorage, and what is loaded back.
import { beforeEach, describe, expect, it } from "vitest";
import { AUDIO_STORAGE_KEY, useAudioStore } from "@/src/store/audio";
import { COLLECTION_STORAGE_KEY, hasAll, useCollectionStore } from "@/src/store/collection";

const saved = (key: string) => JSON.parse(localStorage.getItem(key) ?? "null") as unknown;

beforeEach(() => {
  localStorage.clear();
  useAudioStore.setState({ enabled: false, unlocked: false });
  useCollectionStore.setState({ collected: [] });
  localStorage.clear(); // setState above also writes; start every test from empty storage
});

describe("audio store", () => {
  it("has sound off by default (FR-A1)", () => {
    expect(useAudioStore.getState()).toMatchObject({ enabled: false, unlocked: false });
  });

  it("persists only `enabled`, under a versioned key; `unlocked` stays per visit", () => {
    useAudioStore.getState().markUnlocked();
    useAudioStore.getState().toggle();
    expect(saved(AUDIO_STORAGE_KEY)).toEqual({ state: { enabled: true }, version: 1 });
  });

  it("loads the saved preference on rehydrate", async () => {
    localStorage.setItem(
      AUDIO_STORAGE_KEY,
      JSON.stringify({ state: { enabled: true }, version: 1 }),
    );
    await useAudioStore.persist.rehydrate();
    expect(useAudioStore.getState()).toMatchObject({ enabled: true, unlocked: false });
  });

  it("does not hydrate until asked (skipHydration keeps server and client HTML equal)", () => {
    expect(useAudioStore.persist.getOptions().skipHydration).toBe(true);
  });
});

describe("collection store", () => {
  it("collects each stone once, in order, and persists the list", () => {
    const { collect } = useCollectionStore.getState();
    collect("tabla");
    collect("tabla");
    collect("dance-floor");
    expect(useCollectionStore.getState().collected).toEqual(["tabla", "dance-floor"]);
    expect(saved(COLLECTION_STORAGE_KEY)).toEqual({
      state: { collected: ["tabla", "dance-floor"] },
      version: 1,
    });
  });

  it("does not notify subscribers when a stone is collected again", () => {
    useCollectionStore.getState().collect("tabla");
    let calls = 0;
    const unsubscribe = useCollectionStore.subscribe(() => calls++);
    useCollectionStore.getState().collect("tabla");
    unsubscribe();
    expect(calls).toBe(0);
  });

  it("restores collected stones on rehydrate", async () => {
    localStorage.setItem(
      COLLECTION_STORAGE_KEY,
      JSON.stringify({ state: { collected: ["peaks"] }, version: 1 }),
    );
    await useCollectionStore.persist.rehydrate();
    expect(useCollectionStore.getState().collected).toEqual(["peaks"]);
  });

  it("reset clears the collection", () => {
    useCollectionStore.getState().collect("tabla");
    useCollectionStore.getState().reset();
    expect(useCollectionStore.getState().collected).toEqual([]);
  });

  it("hasAll is true only when every stone is collected (FR-P2 reward)", () => {
    const stones = ["a", "b", "c"];
    expect(hasAll(["a", "b"], stones)).toBe(false);
    expect(hasAll(["c", "a", "b"], stones)).toBe(true);
    expect(hasAll([], [])).toBe(false); // no stones in content: no reward
  });
});
