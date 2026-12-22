import type { AnuimeMove } from "@/lib/anuime-power";

import { afterimageStepMove } from "../../../registry/items/components/anuime-afterimage-step-move/anuime-afterimage-step-move";
import { blueprintScanMove } from "../../../registry/items/components/anuime-blueprint-scan-move/anuime-blueprint-scan-move";
import { bulwarkMove } from "../../../registry/items/components/anuime-bulwark-move/anuime-bulwark-move";
import { dreamCacheMove } from "../../../registry/items/components/anuime-dream-cache-move/anuime-dream-cache-move";
import { everyonesDreamMove } from "../../../registry/items/components/anuime-everyones-dream-move/anuime-everyones-dream-move";
import { failsafeMove } from "../../../registry/items/components/anuime-failsafe-move/anuime-failsafe-move";
import { gridforgeAssemblyMove } from "../../../registry/items/components/anuime-gridforge-assembly-move/anuime-gridforge-assembly-move";
import { latticeReforgeMove } from "../../../registry/items/components/anuime-lattice-reforge-move/anuime-lattice-reforge-move";
import { loadTransferMove } from "../../../registry/items/components/anuime-load-transfer-move/anuime-load-transfer-move";
import { lullabyMove } from "../../../registry/items/components/anuime-lullaby-move/anuime-lullaby-move";
import { mischiefMirrorMove } from "../../../registry/items/components/anuime-mischief-mirror-move/anuime-mischief-mirror-move";
import { overheatMove } from "../../../registry/items/components/anuime-overheat-move/anuime-overheat-move";
import { pearlOrbitMove } from "../../../registry/items/components/anuime-pearl-orbit-move/anuime-pearl-orbit-move";
import { signalCutMove } from "../../../registry/items/components/anuime-signal-cut-move/anuime-signal-cut-move";
import { staticSeveranceMove } from "../../../registry/items/components/anuime-static-severance-move/anuime-static-severance-move";
import { stillWaterMove } from "../../../registry/items/components/anuime-still-water-move/anuime-still-water-move";
import { thousandSilencesMove } from "../../../registry/items/components/anuime-thousand-silences-move/anuime-thousand-silences-move";
import { wishbloomMove } from "../../../registry/items/components/anuime-wishbloom-move/anuime-wishbloom-move";
import { zeroFrameMove } from "../../../registry/items/components/anuime-zero-frame-move/anuime-zero-frame-move";

/** A move whose own words don't matter to the page that plays it. */
const move = <Words extends Record<string, string>>(power: AnuimeMove<Words>) =>
  power as unknown as AnuimeMove;

/** Every power that plays on a stage, by the end of its address on the powers page. */
export const powers = {
  "signal-cut": move(signalCutMove),
  "still-water": move(stillWaterMove),
  "afterimage-step": move(afterimageStepMove),
  "static-severance": move(staticSeveranceMove),
  "thousand-silences": move(thousandSilencesMove),
  "zero-frame": move(zeroFrameMove),
  "dream-cache": move(dreamCacheMove),
  "pearl-orbit": move(pearlOrbitMove),
  lullaby: move(lullabyMove),
  "mischief-mirror": move(mischiefMirrorMove),
  wishbloom: move(wishbloomMove),
  "everyones-dream": move(everyonesDreamMove),
  "gridforge-assembly": move(gridforgeAssemblyMove),
  "blueprint-scan": move(blueprintScanMove),
  bulwark: move(bulwarkMove),
  "load-transfer": move(loadTransferMove),
  failsafe: move(failsafeMove),
  overheat: move(overheatMove),
  "lattice-reforge": move(latticeReforgeMove),
} as const satisfies Record<string, AnuimeMove>;

export type PowerId = keyof typeof powers;
export const powerIds = Object.keys(powers) as PowerId[];

export function isPowerId(value: unknown): value is PowerId {
  return typeof value === "string" && Object.hasOwn(powers, value);
}

/** The shelves on the powers page, in order. */
export const powerShelves = [
  { id: "kira", name: "Kira", ids: powerIds.slice(0, 6) },
  { id: "mochi", name: "Mochi", ids: powerIds.slice(6, 12) },
  { id: "atlas", name: "Atlas", ids: powerIds.slice(12, 18) },
  { id: "all", name: "Together", ids: powerIds.slice(18) },
] as const;
