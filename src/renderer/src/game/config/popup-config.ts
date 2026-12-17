import {
  ENEMY_DEFINITIONS,
  type EnemyDefinition,
  type EnemyTypeId
} from "./enemy-config";
import {
  SKILL_DEFINITION_BY_ID,
  SKILL_IDS,
  type SkillId
} from "./skill-config";

export const POPUP_STORAGE_KEY = "bullet-hell-game:seen-popups";
export const POPUP_MODAL_DISMISSAL_FALLBACK_DELAY_MS = 1000;
export const POPUP_TOAST_DURATION_MS = 4200;
export const POPUP_MAX_TOAST_COUNT = 3;

export const POPUP_MODES = {
  MODAL: "modal",
  TOAST: "toast",
} as const;

export type PopupMode =
  (typeof POPUP_MODES)[keyof typeof POPUP_MODES];

export const POPUP_IDS = {
  CONTROLS: "controls.basic",
  SKILL_RAPID_FIRE: "skill.rapid-fire.picked",
  SKILL_HEAVY_SHOT: "skill.heavy-shot.picked",
  SKILL_FLEET_FOOTED: "skill.fleet-footed.picked",
  SKILL_MAGNET_CORE: "skill.magnet-core.picked",
  SKILL_REINFORCED_HULL: "skill.reinforced-hull.picked",
  SKILL_SPREAD_SHOT: "skill.spread-shot.picked",
  SKILL_PIERCING_ROUNDS: "skill.piercing-rounds.picked",
  SKILL_REPEATER: "skill.repeater.picked",
  SKILL_RICOCHET_ROUNDS: "skill.ricochet-rounds.picked",
  SKILL_ORBIT_DRONES: "skill.orbit-drones.picked",
  SKILL_ARC_ROUNDS: "skill.arc-rounds.picked"
} as const;

/**
 * Every enemy type gets a first-encounter popup, so its id is built from the
 * enemy id instead of being listed by hand. Adding an enemy to
 * `ENEMY_DEFINITIONS` is enough to give it a popup.
 */
export type EnemyPopupId = `enemy.${EnemyTypeId}.first-seen`;

export const getEnemyPopupId = (enemyTypeId: EnemyTypeId): EnemyPopupId =>
  `enemy.${enemyTypeId}.first-seen`;

export type PopupId =
  | (typeof POPUP_IDS)[keyof typeof POPUP_IDS]
  | EnemyPopupId;

type SkillPopupId = (typeof POPUP_IDS)[
  | "SKILL_RAPID_FIRE"
  | "SKILL_HEAVY_SHOT"
  | "SKILL_FLEET_FOOTED"
  | "SKILL_MAGNET_CORE"
  | "SKILL_REINFORCED_HULL"
  | "SKILL_SPREAD_SHOT"
  | "SKILL_PIERCING_ROUNDS"
  | "SKILL_REPEATER"
  | "SKILL_RICOCHET_ROUNDS"
  | "SKILL_ORBIT_DRONES"
  | "SKILL_ARC_ROUNDS"
];

export type PopupDefinition = {
  id: PopupId;
  mode: PopupMode;
  eyebrow: string;
  title: string;
  body: string;
  presentation?: PopupPresentation;
  /** Set on skill pickup toasts so they can wear that skill's art and accent. */
  skillId?: SkillId;
};

export const POPUP_VISUALS = {
  CONTROLS: "controls",
  ENEMY: "enemy"
} as const;

export type PopupPresentation =
  | { visual: typeof POPUP_VISUALS.CONTROLS }
  | { visual: typeof POPUP_VISUALS.ENEMY; enemyTypeId: EnemyTypeId };

export type PopupState = PopupDefinition & {
  shownAtMs: number;
};

const createEnemyPopupDefinition = (
  enemy: EnemyDefinition
): PopupDefinition => ({
  id: getEnemyPopupId(enemy.id),
  mode: POPUP_MODES.MODAL,
  eyebrow: "Enemy Intel",
  title: enemy.name,
  body: enemy.intel.description,
  presentation: { visual: POPUP_VISUALS.ENEMY, enemyTypeId: enemy.id }
});

const ENEMY_POPUP_DEFINITIONS = Object.fromEntries(
  Object.values(ENEMY_DEFINITIONS).map((enemy) => [
    getEnemyPopupId(enemy.id),
    createEnemyPopupDefinition(enemy)
  ])
) as Record<EnemyPopupId, PopupDefinition>;

const createSkillPopupDefinition = (
  id: SkillPopupId,
  skillId: SkillId
): PopupDefinition => {
  const skill = SKILL_DEFINITION_BY_ID[skillId];

  return {
    id,
    mode: POPUP_MODES.TOAST,
    eyebrow: "Skill Unlocked",
    title: skill.name,
    body: skill.pickupMessage,
    skillId
  };
};

export const POPUP_DEFINITIONS = {
  [POPUP_IDS.CONTROLS]: {
    id: POPUP_IDS.CONTROLS,
    mode: POPUP_MODES.MODAL,
    eyebrow: "Pilot Briefing",
    title: "Keep moving",
    body: "Move with WASD or arrow keys. Aim with the cursor. Your weapon fires toward your aim automatically. Press Space or Shift to dash: nothing can hit you mid-dash.",
    presentation: {
      visual: POPUP_VISUALS.CONTROLS
    }
  },
  ...ENEMY_POPUP_DEFINITIONS,
  [POPUP_IDS.SKILL_RAPID_FIRE]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_RAPID_FIRE,
    SKILL_IDS.RAPID_FIRE
  ),
  [POPUP_IDS.SKILL_HEAVY_SHOT]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_HEAVY_SHOT,
    SKILL_IDS.HEAVY_SHOT
  ),
  [POPUP_IDS.SKILL_FLEET_FOOTED]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_FLEET_FOOTED,
    SKILL_IDS.FLEET_FOOTED
  ),
  [POPUP_IDS.SKILL_MAGNET_CORE]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_MAGNET_CORE,
    SKILL_IDS.MAGNET_CORE
  ),
  [POPUP_IDS.SKILL_REINFORCED_HULL]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_REINFORCED_HULL,
    SKILL_IDS.REINFORCED_HULL
  ),
  [POPUP_IDS.SKILL_SPREAD_SHOT]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_SPREAD_SHOT,
    SKILL_IDS.SPREAD_SHOT
  ),
  [POPUP_IDS.SKILL_PIERCING_ROUNDS]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_PIERCING_ROUNDS,
    SKILL_IDS.PIERCING_ROUNDS
  ),
  [POPUP_IDS.SKILL_REPEATER]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_REPEATER,
    SKILL_IDS.REPEATER
  ),
  [POPUP_IDS.SKILL_RICOCHET_ROUNDS]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_RICOCHET_ROUNDS,
    SKILL_IDS.RICOCHET_ROUNDS
  ),
  [POPUP_IDS.SKILL_ORBIT_DRONES]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_ORBIT_DRONES,
    SKILL_IDS.ORBIT_DRONES
  ),
  [POPUP_IDS.SKILL_ARC_ROUNDS]: createSkillPopupDefinition(
    POPUP_IDS.SKILL_ARC_ROUNDS,
    SKILL_IDS.ARC_ROUNDS
  )
} satisfies Record<PopupId, PopupDefinition>;

export const SKILL_POPUP_ID_BY_SKILL = {
  [SKILL_IDS.RAPID_FIRE]: POPUP_IDS.SKILL_RAPID_FIRE,
  [SKILL_IDS.HEAVY_SHOT]: POPUP_IDS.SKILL_HEAVY_SHOT,
  [SKILL_IDS.FLEET_FOOTED]: POPUP_IDS.SKILL_FLEET_FOOTED,
  [SKILL_IDS.MAGNET_CORE]: POPUP_IDS.SKILL_MAGNET_CORE,
  [SKILL_IDS.REINFORCED_HULL]: POPUP_IDS.SKILL_REINFORCED_HULL,
  [SKILL_IDS.SPREAD_SHOT]: POPUP_IDS.SKILL_SPREAD_SHOT,
  [SKILL_IDS.PIERCING_ROUNDS]: POPUP_IDS.SKILL_PIERCING_ROUNDS,
  [SKILL_IDS.REPEATER]: POPUP_IDS.SKILL_REPEATER,
  [SKILL_IDS.RICOCHET_ROUNDS]: POPUP_IDS.SKILL_RICOCHET_ROUNDS,
  [SKILL_IDS.ORBIT_DRONES]: POPUP_IDS.SKILL_ORBIT_DRONES,
  [SKILL_IDS.ARC_ROUNDS]: POPUP_IDS.SKILL_ARC_ROUNDS
} as const satisfies Record<SkillId, SkillPopupId>;
