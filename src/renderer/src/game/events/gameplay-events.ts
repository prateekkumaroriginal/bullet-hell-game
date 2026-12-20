import Phaser from "phaser";
import { type LearnedSkill, type SkillChoice } from "../systems/SkillController";
import { type SkillId, type SkillStackState } from "../config/skill-config";
import { type LevelId } from "../config/stage-config";
import { type EnemyTypeId } from "../config/enemy-config";

export const GAMEPLAY_EVENTS = {
  GAME_STARTED: "game:started",
  GAME_PAUSED: "game:paused",
  GAME_RESUMED: "game:resumed",
  GAME_OVER: "game:over",
  WAVE_COMPLETED: "wave:completed",
  LEVEL_COMPLETE: "level:complete",
  SKILL_SELECTION_STARTED: "skill-selection:started",
  SKILL_SELECTION_ENDED: "skill-selection:ended",
  SKILLS_CHANGED: "skills:changed",
  PLAYER_HEALTH_CHANGED: "player:health-changed",
  PLAYER_PROGRESSION_CHANGED: "player:progression-changed",
  WAVE_CHANGED: "wave:changed",
  WAVE_ANNOUNCEMENT_CHANGED: "wave:announcement-changed",
  SKILL_ACQUIRED: "skill:acquired",
  ENEMY_DISCOVERED: "enemy:discovered",
  COMBO_CHANGED: "combo:changed",
  PLAYER_DASHED: "player:dashed",
  BOSS_CHANGED: "boss:changed"
} as const;

export type GameplayEventName = (typeof GAMEPLAY_EVENTS)[keyof typeof GAMEPLAY_EVENTS];

export type PlayerHealthChangedPayload = {
  current: number;
  max: number;
};

export type PlayerProgressionChangedPayload = {
  level: number;
  experience: number;
  experienceToNextLevel: number;
};

export type GameStartedPayload = {
  selectedLevelId: LevelId;
  currentWave: number;
  totalWaves: number;
  playerHealth: PlayerHealthChangedPayload;
  playerProgression: PlayerProgressionChangedPayload;
  learnedSkillStacks: readonly SkillStackState[];
};

/** Totals for one run, shown on the result screens. Not saved. */
export type RunStats = {
  enemiesDefeated: number;
  elapsedMs: number;
};

export type GameOverPayload = {
  selectedLevelId: LevelId;
  currentWave: number;
  runStats: RunStats;
};

export type WaveCompletedPayload = {
  selectedLevelId: LevelId;
  nextWave: number;
  playerHealth: PlayerHealthChangedPayload;
  playerProgression: PlayerProgressionChangedPayload;
  learnedSkillStacks: readonly SkillStackState[];
};

export type LevelCompletePayload = {
  selectedLevelId: LevelId;
  currentWave: number;
  totalWaves: number;
  runStats: RunStats;
};

/** A point on screen as a 0-1 fraction of the game view's width and height. */
export type ScreenRatioPoint = {
  xRatio: number;
  yRatio: number;
};

export type SkillSelectionStartedPayload = {
  offeredAtLevel: number;
  choices: readonly SkillChoice[];
  /** Ship position when the level was reached; the UI intro starts from it. */
  origin: ScreenRatioPoint;
};

export type SkillsChangedPayload = {
  learnedSkills: readonly LearnedSkill[];
};

export type WaveChangedPayload = {
  current: number;
  total: number;
  enemiesRemaining: number;
  /** Enemies the current wave spawns in total; with enemiesRemaining it gives wave progress. */
  enemiesTotal: number;
  isComplete: boolean;
};

export type WaveAnnouncementChangedPayload = {
  id: number;
  waveNumber: number;
  totalWaves: number;
  isVisible: boolean;
  /** Set when the wave is a boss fight; the announcement shows the boss. */
  bossTypeId: EnemyTypeId | null;
};

/** The boss in the arena, for the HUD health bar. Null when there is none. */
export type BossChangedPayload = {
  enemyTypeId: EnemyTypeId;
  name: string;
  health: number;
  maxHealth: number;
  /** 1-based, so it can be shown as-is. */
  phaseNumber: number;
  phaseCount: number;
} | null;

export type SkillAcquiredPayload = {
  skillId: SkillId;
};

export type EnemyDiscoveredPayload = {
  enemyTypeId: EnemyTypeId;
};

export type PlayerDashedPayload = {
  /** Dashes so far this run. The HUD restarts its cooldown bar on each change. */
  useCount: number;
  cooldownMs: number;
};

export type ComboChangedPayload = {
  count: number;
  best: number;
  timeoutMs: number;
};

export type GameplayEventPayloads = {
  [GAMEPLAY_EVENTS.GAME_STARTED]: GameStartedPayload;
  [GAMEPLAY_EVENTS.GAME_PAUSED]: undefined;
  [GAMEPLAY_EVENTS.GAME_RESUMED]: undefined;
  [GAMEPLAY_EVENTS.GAME_OVER]: GameOverPayload;
  [GAMEPLAY_EVENTS.WAVE_COMPLETED]: WaveCompletedPayload;
  [GAMEPLAY_EVENTS.LEVEL_COMPLETE]: LevelCompletePayload;
  [GAMEPLAY_EVENTS.SKILL_SELECTION_STARTED]: SkillSelectionStartedPayload;
  [GAMEPLAY_EVENTS.SKILL_SELECTION_ENDED]: undefined;
  [GAMEPLAY_EVENTS.SKILLS_CHANGED]: SkillsChangedPayload;
  [GAMEPLAY_EVENTS.PLAYER_HEALTH_CHANGED]: PlayerHealthChangedPayload;
  [GAMEPLAY_EVENTS.PLAYER_PROGRESSION_CHANGED]: PlayerProgressionChangedPayload;
  [GAMEPLAY_EVENTS.WAVE_CHANGED]: WaveChangedPayload;
  [GAMEPLAY_EVENTS.WAVE_ANNOUNCEMENT_CHANGED]: WaveAnnouncementChangedPayload;
  [GAMEPLAY_EVENTS.SKILL_ACQUIRED]: SkillAcquiredPayload;
  [GAMEPLAY_EVENTS.ENEMY_DISCOVERED]: EnemyDiscoveredPayload;
  [GAMEPLAY_EVENTS.COMBO_CHANGED]: ComboChangedPayload;
  [GAMEPLAY_EVENTS.PLAYER_DASHED]: PlayerDashedPayload;
  [GAMEPLAY_EVENTS.BOSS_CHANGED]: BossChangedPayload;
};

type GameplayEventListener<EventName extends GameplayEventName> = (
  payload: GameplayEventPayloads[EventName],
) => void;

const gameplayEvents = new Phaser.Events.EventEmitter();

export function emitGameplayEvent<EventName extends GameplayEventName>(
  eventName: EventName,
  payload: GameplayEventPayloads[EventName],
): void {
  gameplayEvents.emit(eventName, payload);
}

export function onGameplayEvent<EventName extends GameplayEventName>(
  eventName: EventName,
  listener: GameplayEventListener<EventName>,
): () => void {
  gameplayEvents.on(eventName, listener);

  return () => {
    gameplayEvents.off(eventName, listener);
  };
}
