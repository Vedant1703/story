// Lite tier (no WebGL): a still dawn sky behind the panels. The illustrated 2.5D panels per stop
// replace it in T7.2. Also shown while the 3D world is loading.
import { SCENE_PALETTES } from "@/src/lib/designTokens";

const { skyTop, skyHorizon } = SCENE_PALETTES.dawn;

export function LiteBackdrop() {
  return (
    <div
      data-testid="lite-backdrop"
      className="fixed inset-0 -z-10"
      style={{ background: `linear-gradient(${skyTop}, ${skyHorizon})` }}
    />
  );
}
