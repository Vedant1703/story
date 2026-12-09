"use client";

// Any error inside the 3D world (a lost GPU, a driver bug, a failed chunk) falls back to Lite
// instead of taking the page down (NFR-C2): the world is decoration, the story is in the HTML.
import { Component, type ReactNode } from "react";
import { useUiStore } from "@/src/store/ui";
import { LiteBackdrop } from "./LiteBackdrop";

interface Props {
  children: ReactNode;
}

export class WorldErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("3D world failed; showing the Lite drive instead.", error);
    useUiStore.getState().downgradeTier("lite");
  }

  render() {
    return this.state.failed ? <LiteBackdrop /> : this.props.children;
  }
}
