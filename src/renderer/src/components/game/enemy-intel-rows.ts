import { Biohazard, Gauge, Orbit } from "lucide-react";
import { type EnemyDefinition } from "@/game/config/enemy-config";
import { type IntelRow } from "./IntelBlock";

/**
 * The three attribute rows of an enemy, each with its icon and icon colour.
 * The first-encounter popup and the archive both build their rows here, so
 * an attribute looks the same wherever it is shown.
 */
export const getEnemyIntelRows = (
  intel: EnemyDefinition["intel"]
): readonly IntelRow[] => [
  {
    label: "Speed",
    value: intel.speed,
    icon: Gauge,
    iconClassName: "text-cyan-300"
  },
  {
    label: "Behavior",
    value: intel.behavior,
    icon: Orbit,
    iconClassName: "text-violet-300"
  },
  {
    label: "Threat",
    value: intel.threat,
    icon: Biohazard,
    iconClassName: "text-rose-400",
    isDanger: true
  }
];
