import { run, createTimeline, initialState } from "@/sandbox/runtime";
import { useEditor } from "@/sandbox/store";
import Phaser from "phaser";
import { GAME_SCENE_KEY } from "../config/scene-keys";
import { PICKUP_ART } from "../config/pickup-art";
import {
  getLevelDefinition,
  type LevelId
} from "../config/stage-config";
import {
  PLAYER_TEXTURE_KEY,
  PLAYER_TEXTURE_URL,
} from "../config/player-config";
import {
  GAMEPLAY_COMMANDS,
  onGameplayCommand,
} from "../events/gameplay-commands";
import {
  emitGameplayEvent,
  GAMEPLAY_EVENTS,
  onGameplayEvent,
  type PlayerProgressionChangedPayload,
} from "../events/gameplay-events";
import {
  GAME_SESSION_PHASES,
  type GameSessionPhase,
  INITIAL_WAVE_NUMBER,
} from "../state/game-session-state";
import { bindGameUiStoreToGameplayEvents } from "../state/game-ui-event-sync";
import { useGameUiStore } from "../state/use-game-ui-store";
import {
  DEFAULT_SKILL_MODIFIERS,
  getSkillRuntimeModifiers,
  type SkillId,
  type SkillRuntimeModifiers,
  type SkillStackState,
} from "../config/skill-config";
import {
  ENEMY_SPRITE_DEFINITIONS
} from "../config/enemy-config";
import { getEnemyPopupId } from "../config/popup-config";
import { combatAudio } from "../audio/game-audio";
import { type CombatFeedback } from "../fx/combat-feedback";
import { CombatFxController } from "../fx/CombatFxController";
import {
  hasSeenPopup,
  showPopupOnce
} from "../state/popup-ui-service";
import { AimController } from "../systems/AimController";
import { ArenaBounds } from "../systems/ArenaBounds";
import { ArenaRenderer } from "../systems/ArenaRenderer";
import { COMBO_ENABLED } from "../config/combo-config";
import {
  LEVEL_UP_INTRO_MS,
  LEVEL_UP_SURGE_SCALE
} from "../config/level-up-config";
import {
  GAME_OVER_OUTRO,
  LEVEL_COMPLETE_OUTRO
} from "../config/session-outro-config";
import { ComboController } from "../systems/ComboController";
import { EnemyController } from "../systems/EnemyController";
import { ExperienceOrbPool } from "../systems/ExperienceOrbPool";
import { HealthPickupPool } from "../systems/HealthPickupPool";
import { OrbitalController } from "../systems/OrbitalController";
import { type GameplayController } from "../systems/GameplayController";
import { PlayerController } from "../systems/PlayerController";
import { PlayerProgressionController } from "../systems/PlayerProgressionController";
import { SkillController, type SkillChoice } from "../systems/SkillController";
import { WaveController } from "../systems/WaveController";
import { WeaponController } from "../systems/WeaponController";
import { fitCameraToArena } from "../systems/arena-view";

/** Phases that stop Phaser's timers, so waves and spawns wait. */
const CLOCK_STOPPED_PHASES: ReadonlySet<GameSessionPhase> = new Set([
  GAME_SESSION_PHASES.PAUSED,
  GAME_SESSION_PHASES.POPUP,
  GAME_SESSION_PHASES.SKILL_SELECT
]);

/**
 * Phases where the world is on hold: effects freeze in place instead of
 * playing out. Skill select is deliberately not here: the level-up burst must
 * always run to its end, however choppy the frame rate, or a half-finished
 * ring would resume after the player picks a skill.
 */
const FX_FROZEN_PHASES: ReadonlySet<GameSessionPhase> = new Set([
  GAME_SESSION_PHASES.PAUSED,
  GAME_SESSION_PHASES.POPUP
]);

type EndedSessionPhase = Extract<
  GameSessionPhase,
  typeof GAME_SESSION_PHASES.GAME_OVER | typeof GAME_SESSION_PHASES.LEVEL_COMPLETE
>;

/**
 * The short effect between a run ending and its result screen. While one is
 * active the session still counts as "playing" (so pausing works), but only
 * the outro itself is updated.
 */
type SessionOutro = {
  phase: EndedSessionPhase;
  elapsedMs: number;
  hasFlared: boolean;
};

export class GameScene extends Phaser.Scene {
  private arenaBounds?: ArenaBounds;
  private arenaRenderer?: ArenaRenderer;
  private combatFx?: CombatFxController;
  private comboController?: ComboController;
  private levelUpIntroRemainingMs = 0;
  private sessionOutro: SessionOutro | null = null;
  private enemiesDefeated = 0;
  private sessionElapsedMs = 0;
  private aimController?: AimController;
  private enemyController?: EnemyController;
  private experienceOrbPool?: ExperienceOrbPool;
  private healthPickupPool?: HealthPickupPool;
  private orbitalController?: OrbitalController;
  private playerController?: PlayerController;
  private playerProgressionController?: PlayerProgressionController;
  private skillController?: SkillController;
  private waveController?: WaveController;
  private timeline?: (elapsed: number) => void;
  private weaponController?: WeaponController;
  private readonly gameplayControllers: GameplayController[] = [];
  private readonly cleanupCallbacks: Array<() => void> = [];
  private readonly pendingSkillChoiceLevels: number[] = [];
  private activeSkillChoices: readonly SkillChoice[] = [];
  private hasDestroyedSceneResources = false;
  private currentSessionPhase: GameSessionPhase = GAME_SESSION_PHASES.IDLE;
  private isBossIntroActive = false;
  private selectedLevelId: LevelId | null = null;

  private get sessionPhase(): GameSessionPhase {
    return this.currentSessionPhase;
  }

  /**
   * Every phase change goes through here so the render loop can never be left
   * asleep. While paused, Phaser stops updating and drawing entirely: the
   * canvas holds its last frame, which lets the pause menu blur it once
   * instead of re-blurring a fresh frame 60 times a second.
   */
  private set sessionPhase(nextPhase: GameSessionPhase) {
    this.currentSessionPhase = nextPhase;
    this.syncGameClock();
  }

  /**
   * The boss intro freezes the game like the pause menu does, but keeps the
   * session "playing". It is a separate flag so that pausing or a popup in the
   * middle of the intro returns to the intro, not to a running game.
   */
  private setBossIntroActive(isActive: boolean): void {
    this.isBossIntroActive = isActive;
    this.syncGameClock();
  }

  /** Runs or stops Phaser's timers and render loop to match the session. */
  private syncGameClock(): void {
    const { loop, events } = this.game;

    this.time.paused =
      this.isBossIntroActive || CLOCK_STOPPED_PHASES.has(this.sessionPhase);

    if (this.sessionPhase === GAME_SESSION_PHASES.PAUSED) {
      loop.sleep();
      return;
    }

    if (this.isBossIntroActive) {
      // A run can start on the boss wave, before the ship was ever drawn. Draw
      // the current frame first, then stop on it.
      events.off(Phaser.Core.Events.POST_RENDER, this.sleepForBossIntro, this);
      events.once(Phaser.Core.Events.POST_RENDER, this.sleepForBossIntro, this);
      return;
    }

    if (!loop.running) {
      // Drop the time spent asleep so the first frame back gets a normal delta.
      loop.resetDelta();
      loop.wake();
    }
  }

  private sleepForBossIntro(): void {
    if (this.isBossIntroActive) {
      this.game.loop.sleep();
    }
  }

  /**
   * Single routing point for combat "facts". Gameplay systems call this; it
   * fans out to visual effects, sound and the combo tracker. Optional chaining
   * makes late calls (after a session ends) harmless no-ops.
   */
  private readonly combatFeedback: CombatFeedback = {
    enemySpawnWarned: (x, y, typeId, radius) => {
      this.combatFx?.enemySpawnWarned(x, y, typeId, radius);
    },
    enemySpawned: (x, y, typeId, radius) => {
      this.combatFx?.enemySpawned(x, y, typeId, radius);
    },
    enemyHit: (x, y, typeId) => {
      this.combatFx?.enemyHit(x, y, typeId);
      combatAudio.enemyHit(x, y, typeId);
    },
    enemyKilled: (x, y, typeId, radius) => {
      this.combatFx?.enemyKilled(x, y, typeId, radius);
      combatAudio.enemyKilled(x, y, typeId, radius);
      this.comboController?.registerKill();
      this.enemiesDefeated += 1;
    },
    enemyFired: (x, y, typeId) => {
      this.combatFx?.enemyFired(x, y, typeId);
      combatAudio.enemyFired(x, y, typeId);
    },
    bossPhaseChanged: (x, y, typeId, radius) => {
      this.combatFx?.bossPhaseChanged(x, y, typeId, radius);
      combatAudio.bossPhaseChanged(x, y, typeId, radius);
    },
    bossDefeated: (x, y, typeId, radius) => {
      this.combatFx?.bossDefeated(x, y, typeId, radius);
      combatAudio.bossDefeated(x, y, typeId, radius);
    },
    enemyLunged: (x, y, typeId, radius) => {
      this.combatFx?.enemyLunged(x, y, typeId, radius);
      combatAudio.enemyLunged(x, y, typeId, radius);
    },
    bossPulled: (x, y, typeId, radius) => {
      this.combatFx?.bossPulled(x, y, typeId, radius);
      combatAudio.bossPulled(x, y, typeId, radius);
    },
    playerDamaged: (x, y) => {
      this.combatFx?.playerDamaged(x, y);
      combatAudio.playerDamaged(x, y);
      this.comboController?.breakCombo();
    },
    playerDashed: (x, y) => {
      this.combatFx?.playerDashed(x, y);
      combatAudio.playerDashed(x, y);
    },
    weaponFired: (x, y, directionX, directionY) => {
      this.combatFx?.weaponFired(x, y, directionX, directionY);
      combatAudio.weaponFired(x, y, directionX, directionY);
    },
    experienceCollected: (x, y) => {
      this.combatFx?.experienceCollected(x, y);
      combatAudio.experienceCollected(x, y);
    },
    healthCollected: (x, y) => {
      this.combatFx?.healthCollected(x, y);
      combatAudio.healthCollected(x, y);
    }
  };

  constructor() {
    super(GAME_SCENE_KEY);
  }

  preload(): void {
    this.load.image(PLAYER_TEXTURE_KEY, PLAYER_TEXTURE_URL);

    for (const art of Object.values(PICKUP_ART)) {
      this.load.spritesheet(art.key, art.url, {
        frameWidth: art.frameSize,
        frameHeight: art.frameSize
      });
    }

    for (const enemySpriteDefinition of Object.values(ENEMY_SPRITE_DEFINITIONS)) {
      this.load.spritesheet(
        enemySpriteDefinition.textureKey,
        enemySpriteDefinition.textureUrl,
        {
          frameWidth: enemySpriteDefinition.frameWidth,
          frameHeight: enemySpriteDefinition.frameHeight
        }
      );
    }
  }

  create(): void {
    this.hasDestroyedSceneResources = false;
    this.registerEnemyAnimations();
    useGameUiStore.getState().resetGameUiState();
    this.registerCleanup(bindGameUiStoreToGameplayEvents());
    this.arenaBounds = new ArenaBounds();
    this.handleResize();
    this.arenaRenderer = new ArenaRenderer(this, this.arenaBounds);
    this.combatFx = new CombatFxController(this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.registerCleanup(() => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    });

    this.registerGameplayCommandListeners();
    if (import.meta.env.DEV) {
      useEditor.setState({ ready: true });
      this.registerCleanup(() => useEditor.setState({ ready: false }));
    }
    if (import.meta.env.DEV) {
      void import("../debug/install-hitbox-debug-overlay").then(
        ({ installHitboxDebugOverlay }) => {
          if (this.hasDestroyedSceneResources) {
            return;
          }

          this.registerCleanup(
            installHitboxDebugOverlay(this, () => ({
              enemyController: this.enemyController,
              playerController: this.playerController,
              weaponController: this.weaponController
            }))
          );
        }
      );
    }
    this.registerCleanup(
      onGameplayEvent(GAMEPLAY_EVENTS.LEVEL_COMPLETE, () => {
        this.endSession(GAME_SESSION_PHASES.LEVEL_COMPLETE);
      }),
    );
    this.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      this.destroySceneResources,
      this,
    );
    this.events.once(
      Phaser.Scenes.Events.DESTROY,
      this.destroySceneResources,
      this,
    );
  }

  private registerEnemyAnimations(): void {
    for (const enemySpriteDefinition of Object.values(ENEMY_SPRITE_DEFINITIONS)) {
      if (this.anims.exists(enemySpriteDefinition.animationKey)) {
        continue;
      }

      this.anims.create({
        key: enemySpriteDefinition.animationKey,
        frames: this.anims.generateFrameNumbers(
          enemySpriteDefinition.textureKey,
          {
            start: enemySpriteDefinition.frameStart,
            end: enemySpriteDefinition.frameEnd
          }
        ),
        frameRate: enemySpriteDefinition.frameRate,
        repeat: enemySpriteDefinition.repeat
      });
    }
  }

  update(_: number, delta: number): void {
    // Ambient visuals run in every phase so menus get a living backdrop.
    this.updateBackdrop(delta);
    // The ship swells and settles while the level-up intro plays.
    const isLevelUpIntro =
      this.sessionPhase === GAME_SESSION_PHASES.SKILL_SELECT &&
      this.levelUpIntroRemainingMs > 0;

    if (isLevelUpIntro) {
      this.levelUpIntroRemainingMs = Math.max(
        0,
        this.levelUpIntroRemainingMs - delta
      );
      this.playerController?.setSurge(
        1 - this.levelUpIntroRemainingMs / LEVEL_UP_INTRO_MS,
        LEVEL_UP_SURGE_SCALE
      );
    }

    this.combatFx?.setFrozen(
      this.isBossIntroActive || FX_FROZEN_PHASES.has(this.sessionPhase)
    );
    this.combatFx?.update(delta);

    if (
      this.isBossIntroActive ||
      this.sessionPhase !== GAME_SESSION_PHASES.PLAYING
    ) {
      return;
    }

    if (this.sessionOutro) {
      this.updateSessionOutro(this.sessionOutro, delta);
      return;
    }

    this.sessionElapsedMs += delta;
    this.comboController?.update(delta);
    this.updatePlayer(delta);
    this.updateWeapons(delta);
    this.updateEnemies(delta);
    // The sandbox timeline just announced a boss, so the rest of the frame waits.
    if (import.meta.env.DEV && this.isBossIntroActive) return;
    this.resolveCombatCollisions(delta);
    this.updateGameOverState();
    this.updateEffects(delta);
    if (import.meta.env.DEV) {
      void import("../debug/publish-game-debug-stats").then(
        ({ publishGameDebugStats }) => {
          publishGameDebugStats({
            aimController: this.aimController,
            delta,
            displayObjectCount: this.children.list.length,
            enemyController: this.enemyController,
            experienceOrbPool: this.experienceOrbPool,
            fps: this.game.loop.actualFps,
            gameTimeMs: this.time.now,
            isPaused: this.time.paused,
            playerController: this.playerController,
            playerProgressionController: this.playerProgressionController,
            renderer: this.game.renderer,
            selectedLevelId: this.selectedLevelId,
            sessionPhase: this.sessionPhase,
            skillController: this.skillController,
            skillModifiers: this.getSkillRuntimeModifiers(),
            waveController: this.waveController,
            weaponController: this.weaponController,
          });
        },
      );
    }
  }

  private registerGameplayCommandListeners(): void {
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.START_GAME, (command) => {
        this.startSession(
          command.selectedLevelId,
          command.startingWave,
          command.startingPlayerHealth,
          command.startingPlayerProgression,
          command.startingSkillStacks,
        );
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.RESTART_GAME, () => {
        this.restartSession();
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.RETURN_TO_MENU, () => {
        this.returnToMenu();
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.RETURN_TO_LEVEL_SELECT, () => {
        this.returnToLevelSelect();
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.PAUSE_GAME, () => {
        this.pauseSession();
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.RESUME_GAME, () => {
        this.resumeSession();
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.SELECT_SKILL, (command) => {
        this.selectSkill(command.skillId);
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.COMPLETE_POPUP_DISMISSAL, () => {
        this.completePopupDismissal();
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.COMPLETE_BOSS_INTRO, () => {
        this.completeBossIntro();
      }),
    );
    this.registerCleanup(
      onGameplayCommand(GAMEPLAY_COMMANDS.BLOCK_GAMEPLAY_FOR_POPUP, () => {
        this.blockGameplayForPopup();
      }),
    );
  }

  private canStartSession(): boolean {
    return (
      this.sessionPhase === GAME_SESSION_PHASES.IDLE ||
      this.sessionPhase === GAME_SESSION_PHASES.GAME_OVER ||
      this.sessionPhase === GAME_SESSION_PHASES.LEVEL_COMPLETE
    );
  }

  private canRestartSession(): boolean {
    return (
      this.selectedLevelId !== null &&
      this.sessionPhase !== GAME_SESSION_PHASES.IDLE
    );
  }

  private canReturnToMenu(): boolean {
    return this.sessionPhase !== GAME_SESSION_PHASES.IDLE;
  }

  private startSession(
    selectedLevelId: LevelId,
    startingWave = INITIAL_WAVE_NUMBER,
    startingPlayerHealth?: number,
    startingPlayerProgression?: PlayerProgressionChangedPayload,
    startingSkillStacks: readonly SkillStackState[] = [],
  ): void {
    if (!this.canStartSession()) {
      return;
    }

    if (import.meta.env.DEV && run) {
      const initial = initialState(run);
      startingPlayerHealth = initial.hp;
      startingPlayerProgression = initial.progression;
      startingSkillStacks = initial.skills;
    }
    const selectedLevel = getLevelDefinition(selectedLevelId);
    const clampedStartingWave = Phaser.Math.Clamp(
      startingWave,
      INITIAL_WAVE_NUMBER,
      selectedLevel.waves.length,
    );

    this.destroyGameplayControllers();
    this.clearSkillSelectionState();
    useGameUiStore.getState().resetGameUiState();
    this.combatFx?.clear();
    this.sessionPhase = GAME_SESSION_PHASES.PLAYING;
    this.selectedLevelId = selectedLevelId;
    this.sessionOutro = null;
    this.enemiesDefeated = 0;
    this.sessionElapsedMs = 0;

    const arenaBounds = this.getArenaBoundsOrThrow();
    const startingSkillModifiers = getSkillRuntimeModifiers(startingSkillStacks);

    this.playerController = new PlayerController(
      this,
      arenaBounds,
      () => this.getSkillRuntimeModifiers(),
      this.combatFeedback,
      startingPlayerHealth,
      startingSkillModifiers.maxHealthBonus,
    );
    this.skillController = new SkillController(
      this.playerController,
      startingSkillStacks,
    );
    this.publishLearnedSkills();
    this.comboController = COMBO_ENABLED ? new ComboController() : undefined;
    this.combatFx?.setThrusterTarget(this.playerController.gameObject);
    this.playerProgressionController = new PlayerProgressionController(
      (level) => {
        const player = this.getPlayerControllerOrThrow().gameObject;

        this.combatFx?.levelUp(player.x, player.y);
        combatAudio.levelUp();
        this.queueSkillChoice(level);
      },
      startingPlayerProgression,
    );
    this.aimController = new AimController(
      this,
      () => this.getPlayerControllerOrThrow().gameObject,
    );
    this.weaponController = new WeaponController(
      this,
      arenaBounds,
      () => this.getPlayerControllerOrThrow().gameObject,
      () => this.getAimControllerOrThrow().updateAimDirection(),
      () => this.getAimControllerOrThrow().direction,
      () => this.getSkillRuntimeModifiers(),
      this.combatFeedback
    );
    this.enemyController = new EnemyController(
      this,
      arenaBounds,
      () => this.getPlayerControllerOrThrow().gameObject,
      this.combatFeedback
    );
    this.experienceOrbPool = new ExperienceOrbPool(
      this,
      () => this.getSkillRuntimeModifiers(),
      this.combatFeedback
    );
    this.healthPickupPool = new HealthPickupPool(this, this.combatFeedback);
    this.orbitalController = new OrbitalController(
      this,
      () => this.getPlayerControllerOrThrow().gameObject,
      () => this.getSkillRuntimeModifiers()
    );
    if (import.meta.env.DEV && run) {
      this.timeline = createTimeline(run, arenaBounds, this.enemyController, this.healthPickupPool, this.experienceOrbPool, () => {
        this.setBossIntroActive(true);
      });
    }
    this.waveController = new WaveController(
      this,
      this.enemyController,
      selectedLevel.waves,
      (nextWave) => {
        emitGameplayEvent(GAMEPLAY_EVENTS.WAVE_COMPLETED, {
          selectedLevelId,
          nextWave,
          playerHealth: {
            current: this.getPlayerControllerOrThrow().health,
            max: this.getPlayerControllerOrThrow().maxHealth,
          },
          playerProgression:
            this.getPlayerProgressionControllerOrThrow().progression,
          learnedSkillStacks: this.getSkillControllerOrThrow().skillStacks,
        });
      },
      () => {
        this.beginSessionOutro(GAME_SESSION_PHASES.LEVEL_COMPLETE);
      },
      (enemyTypeId) => {
        const popupId = getEnemyPopupId(enemyTypeId);

        return showPopupOnce(popupId) !== null || hasSeenPopup(popupId);
      },
      () => {
        this.setBossIntroActive(true);
      },
      clampedStartingWave,
    );
    if (this.comboController) {
      this.gameplayControllers.push(this.comboController);
    }

    this.gameplayControllers.push(
      this.playerController,
      this.skillController,
      this.playerProgressionController,
      this.aimController,
      this.weaponController,
      this.enemyController,
      this.experienceOrbPool,
      this.healthPickupPool,
      this.orbitalController,
      this.waveController,
    );

    emitGameplayEvent(GAMEPLAY_EVENTS.GAME_STARTED, {
      selectedLevelId,
      currentWave: clampedStartingWave,
      totalWaves: selectedLevel.waves.length,
      playerHealth: {
        current: this.getPlayerControllerOrThrow().health,
        max: this.getPlayerControllerOrThrow().maxHealth,
      },
      playerProgression: this.getPlayerProgressionControllerOrThrow().progression,
      learnedSkillStacks: this.getSkillControllerOrThrow().skillStacks,
    });
  }

  private pauseSession(): void {
    if (this.sessionPhase !== GAME_SESSION_PHASES.PLAYING) {
      return;
    }

    this.sessionPhase = GAME_SESSION_PHASES.PAUSED;
    emitGameplayEvent(GAMEPLAY_EVENTS.GAME_PAUSED, undefined);
  }

  private resumeSession(): void {
    if (this.sessionPhase !== GAME_SESSION_PHASES.PAUSED) {
      return;
    }

    this.sessionPhase = GAME_SESSION_PHASES.PLAYING;
    emitGameplayEvent(GAMEPLAY_EVENTS.GAME_RESUMED, undefined);
  }

  private queueSkillChoice(level: number): void {
    this.pendingSkillChoiceLevels.push(level);

    if (this.sessionPhase === GAME_SESSION_PHASES.PLAYING) {
      this.startNextSkillSelection();
    }
  }

  private startNextSkillSelection(): void {
    const offeredAtLevel = this.pendingSkillChoiceLevels.shift();

    if (offeredAtLevel === undefined) {
      this.clearSkillSelectionState();
      this.sessionPhase = GAME_SESSION_PHASES.PLAYING;
      emitGameplayEvent(GAMEPLAY_EVENTS.SKILL_SELECTION_ENDED, undefined);
      return;
    }

    this.activeSkillChoices =
      this.getSkillControllerOrThrow().createChoices(offeredAtLevel);

    if (this.activeSkillChoices.length === 0) {
      this.startNextSkillSelection();
      return;
    }

    this.sessionPhase = GAME_SESSION_PHASES.SKILL_SELECT;
    this.levelUpIntroRemainingMs = LEVEL_UP_INTRO_MS;
    // The arena fills the window, so a share of one is the same share of the other.
    const player = this.getPlayerControllerOrThrow().gameObject;
    const arenaBounds = this.getArenaBoundsOrThrow();

    emitGameplayEvent(GAMEPLAY_EVENTS.SKILL_SELECTION_STARTED, {
      offeredAtLevel,
      choices: this.activeSkillChoices,
      origin: {
        xRatio: player.x / arenaBounds.width,
        yRatio: player.y / arenaBounds.height
      }
    });
  }

  private selectSkill(skillId: SkillId): void {
    if (this.sessionPhase !== GAME_SESSION_PHASES.SKILL_SELECT) {
      return;
    }

    const selectedChoice = this.activeSkillChoices.find(
      (choice) => choice.id === skillId,
    );

    if (!selectedChoice) {
      return;
    }

    this.getSkillControllerOrThrow().applySkill(selectedChoice.id);
    this.publishLearnedSkills();
    this.startNextSkillSelection();
    emitGameplayEvent(GAMEPLAY_EVENTS.SKILL_ACQUIRED, {
      skillId: selectedChoice.id
    });
  }

  private blockGameplayForPopup(): void {
    if (this.sessionPhase !== GAME_SESSION_PHASES.PLAYING) {
      return;
    }

    this.sessionPhase = GAME_SESSION_PHASES.POPUP;
  }

  private completePopupDismissal(): void {
    if (this.sessionPhase !== GAME_SESSION_PHASES.POPUP) {
      return;
    }

    this.sessionPhase = GAME_SESSION_PHASES.PLAYING;
  }

  private completeBossIntro(): void {
    if (!this.isBossIntroActive) {
      return;
    }

    this.waveController?.finishAnnouncement();
    this.setBossIntroActive(false);
  }

  private returnToMenu(): void {
    if (!this.canReturnToMenu()) {
      return;
    }

    this.resetToIdleSession();
    useGameUiStore.getState().resetGameUiState();
  }

  private returnToLevelSelect(): void {
    if (!this.canReturnToMenu()) {
      return;
    }

    const { stageId } = getLevelDefinition(this.getSelectedLevelIdOrThrow());

    this.resetToIdleSession();
    useGameUiStore.getState().openLevelSelect(stageId);
  }

  private resetToIdleSession(): void {
    this.destroyGameplayControllers();
    this.clearSkillSelectionState();
    // Also removes the grey game-over filter so the menu is in full colour.
    this.combatFx?.clear();
    this.sessionOutro = null;
    this.sessionPhase = GAME_SESSION_PHASES.IDLE;
    this.selectedLevelId = null;
  }

  private restartSession(): void {
    if (!this.canRestartSession()) {
      return;
    }

    const selectedLevelId = this.getSelectedLevelIdOrThrow();

    this.sessionPhase = GAME_SESSION_PHASES.IDLE;
    this.startSession(selectedLevelId);
  }

  private updateBackdrop(delta: number): void {
    if (!this.arenaRenderer) {
      return;
    }

    if (this.playerController) {
      const player = this.playerController.gameObject;

      this.arenaRenderer.setFocus(player.x, player.y);
    } else {
      this.arenaRenderer.resetFocus();
    }

    this.arenaRenderer.update(delta);
  }

  private updatePlayer(delta: number): void {
    this.playerController?.update(delta);
    this.aimController?.update(delta);
    // Sample the final position and aim after movement, including wall clamping.
    if (this.playerController) {
      this.combatFx?.phaseEcho.update(this.playerController.gameObject, delta);
    }
  }

  private updateWeapons(delta: number): void {
    this.weaponController?.update(delta);
    this.orbitalController?.update(delta);
  }

  private updateEnemies(delta: number): void {
    this.enemyController?.update(delta);

    // A boss's pull is applied here, after the player's own movement, so
    // the two simply add up: holding a direction still makes headway.
    const pull = this.enemyController?.playerPull;

    if (pull && (pull.x !== 0 || pull.y !== 0)) {
      this.playerController?.push(pull.x, pull.y);
    }

    if (import.meta.env.DEV && this.timeline) {
      this.timeline(this.sessionElapsedMs);
      return;
    }
    this.waveController?.update(delta);
  }

  private resolveCombatCollisions(delta: number): void {
    if (!this.weaponController || !this.enemyController || !this.playerController) {
      return;
    }

    const deathDrops = this.enemyController.resolveBulletHits(this.weaponController.bullets);

    this.orbitalController?.resolveEnemyHits(this.enemyController, deathDrops);
    this.enemyController.resolveBossDefeat(deathDrops);

    for (const deathDrop of deathDrops) {
      for (
        let orbIndex = 0;
        orbIndex < deathDrop.experienceOrbCount;
        orbIndex += 1
      ) {
        this.experienceOrbPool?.spawn({
          x: deathDrop.x,
          y: deathDrop.y,
          value: (import.meta.env.DEV ? run?.pickupSettings?.xpValue : undefined) ?? deathDrop.experienceValuePerOrb
        });
      }

      // A full hull gets no drop, so pickups never litter the arena unused.
      if (
        this.playerController.health < this.playerController.maxHealth &&
        Math.random() < deathDrop.healthDropChance
      ) {
        this.healthPickupPool?.spawn(deathDrop.x, deathDrop.y);
      }
    }

    this.enemyController.resolvePlayerContact(this.playerController);
    this.enemyController.resolveEnemyBulletHits(this.playerController);

    if (this.experienceOrbPool && this.playerProgressionController) {
      this.experienceOrbPool.resolvePlayerCollection(
        this.playerController,
        this.playerProgressionController,
        delta,
      );
    }

    this.healthPickupPool?.resolvePlayerCollection(this.playerController, delta);
  }

  private updateEffects(delta: number): void {
    // Visual-only effects update last so they can react to the settled frame state.
    this.experienceOrbPool?.update(delta);
    this.healthPickupPool?.update(delta);
  }

  private updateGameOverState(): void {
    if (!this.playerController || !this.waveController) {
      return;
    }

    if (this.playerController.health <= 0) {
      this.beginSessionOutro(GAME_SESSION_PHASES.GAME_OVER);
    }
  }

  /**
   * Start the arena effect for a finished run. The result screen is held back
   * until `finishSessionOutro`, so the player sees why the run ended first.
   */
  private beginSessionOutro(phase: EndedSessionPhase): void {
    // Whichever ending happened first wins if both land on the same frame.
    if (this.sessionOutro || !this.playerController) {
      return;
    }

    const player = this.playerController.gameObject;

    this.sessionOutro = { phase, elapsedMs: 0, hasFlared: false };

    this.combatFx?.phaseEcho.clear();
    if (phase === GAME_SESSION_PHASES.GAME_OVER) {
      player.setVisible(false);
      this.orbitalController?.hide();
      this.combatFx?.setThrusterTarget(null);
      this.combatFx?.playerDestroyed(player.x, player.y);
      combatAudio.playerDestroyed();
      return;
    }

    // The ship may be mid-blink from a recent hit; show it solid for the win.
    player.setAlpha(1);
    // The fight is over, so shots still in the air should not hang frozen.
    this.enemyController?.clearEnemyBullets();
    this.experienceOrbPool?.beginVacuum();
  }

  private updateSessionOutro(outro: SessionOutro, delta: number): void {
    outro.elapsedMs += delta;

    if (outro.phase === GAME_SESSION_PHASES.GAME_OVER) {
      // Everything else stays frozen where it was: the stop is the effect.
      this.combatFx?.setDesaturation(
        Phaser.Math.Clamp(
          (outro.elapsedMs - GAME_OVER_OUTRO.DESATURATE_DELAY_MS) /
            (GAME_OVER_OUTRO.DURATION_MS - GAME_OVER_OUTRO.DESATURATE_DELAY_MS),
          0,
          1
        )
      );

      if (outro.elapsedMs >= GAME_OVER_OUTRO.DURATION_MS) {
        this.finishSessionOutro(outro.phase);
      }

      return;
    }

    const playerController = this.getPlayerControllerOrThrow();
    const player = playerController.gameObject;

    // Shots already in the air fly on and leave; nothing new is fired.
    this.weaponController?.bullets.update(delta);
    this.orbitalController?.update(delta);
    this.healthPickupPool?.update(delta);
    this.experienceOrbPool?.update(delta);
    this.experienceOrbPool?.updateVacuum(delta, player.x, player.y);

    if (outro.elapsedMs >= LEVEL_COMPLETE_OUTRO.FLARE_AT_MS) {
      if (!outro.hasFlared) {
        outro.hasFlared = true;
        this.combatFx?.levelCleared(player.x, player.y);
        combatAudio.levelCleared();
      }

      playerController.setSurge(
        (outro.elapsedMs - LEVEL_COMPLETE_OUTRO.FLARE_AT_MS) /
          (LEVEL_COMPLETE_OUTRO.DURATION_MS - LEVEL_COMPLETE_OUTRO.FLARE_AT_MS),
        LEVEL_COMPLETE_OUTRO.SHIP_SURGE_SCALE
      );
    }

    if (outro.elapsedMs >= LEVEL_COMPLETE_OUTRO.DURATION_MS) {
      this.finishSessionOutro(outro.phase);
    }
  }

  /** Publish the result, which shows its screen, and end the session. */
  private finishSessionOutro(phase: EndedSessionPhase): void {
    const waveController = this.waveController;

    if (!waveController) {
      return;
    }

    const selectedLevelId = this.getSelectedLevelIdOrThrow();
    const runStats = {
      enemiesDefeated: this.enemiesDefeated,
      elapsedMs: this.sessionElapsedMs
    };

    if (phase === GAME_SESSION_PHASES.GAME_OVER) {
      emitGameplayEvent(GAMEPLAY_EVENTS.GAME_OVER, {
        selectedLevelId,
        currentWave: waveController.currentWaveNumber,
        runStats
      });
      this.endSession(GAME_SESSION_PHASES.GAME_OVER);
      return;
    }

    // The scene's own LEVEL_COMPLETE listener ends the session.
    emitGameplayEvent(GAMEPLAY_EVENTS.LEVEL_COMPLETE, {
      selectedLevelId,
      currentWave: waveController.currentWaveNumber,
      totalWaves: waveController.totalWaves,
      runStats
    });
  }

  private registerCleanup(cleanup: () => void): void {
    this.cleanupCallbacks.push(cleanup);
  }

  private destroySceneResources(): void {
    if (this.hasDestroyedSceneResources) {
      return;
    }

    this.hasDestroyedSceneResources = true;

    for (
      let cleanupIndex = this.cleanupCallbacks.length - 1;
      cleanupIndex >= 0;
      cleanupIndex -= 1
    ) {
      this.cleanupCallbacks[cleanupIndex]();
    }

    this.cleanupCallbacks.length = 0;

    this.destroyGameplayControllers();
    this.combatFx?.destroy();
    this.combatFx = undefined;
    this.arenaRenderer?.destroy();
    this.arenaRenderer = undefined;
    this.arenaBounds = undefined;
    this.clearSkillSelectionState();
    this.sessionOutro = null;
    this.sessionPhase = GAME_SESSION_PHASES.IDLE;
    this.selectedLevelId = null;
  }

  private endSession(nextPhase: EndedSessionPhase): void {
    if (
      this.sessionPhase === GAME_SESSION_PHASES.IDLE ||
      this.sessionPhase === GAME_SESSION_PHASES.GAME_OVER ||
      this.sessionPhase === GAME_SESSION_PHASES.LEVEL_COMPLETE
    ) {
      return;
    }

    this.sessionPhase = nextPhase;
    this.sessionOutro = null;
    this.clearSkillSelectionState();
    this.destroyGameplayControllers();
  }

  private destroyGameplayControllers(): void {
    this.setBossIntroActive(false);

    for (
      let controllerIndex = this.gameplayControllers.length - 1;
      controllerIndex >= 0;
      controllerIndex -= 1
    ) {
      this.gameplayControllers[controllerIndex].destroy();
    }

    this.gameplayControllers.length = 0;
    this.combatFx?.setThrusterTarget(null);
    this.comboController = undefined;
    this.weaponController = undefined;
    if (import.meta.env.DEV) this.timeline = undefined;
    this.waveController = undefined;
    this.skillController = undefined;
    this.experienceOrbPool = undefined;
    this.healthPickupPool = undefined;
    this.orbitalController = undefined;
    this.enemyController = undefined;
    this.aimController = undefined;
    this.playerProgressionController = undefined;
    this.playerController = undefined;
  }

  private clearSkillSelectionState(): void {
    this.pendingSkillChoiceLevels.length = 0;
    this.activeSkillChoices = [];
  }

  private getSkillRuntimeModifiers(): SkillRuntimeModifiers {
    return this.skillController?.runtimeModifiers ?? DEFAULT_SKILL_MODIFIERS;
  }

  private publishLearnedSkills(): void {
    emitGameplayEvent(GAMEPLAY_EVENTS.SKILLS_CHANGED, {
      learnedSkills: this.getSkillControllerOrThrow().learnedSkills,
    });
  }

  private handleResize(): void {
    const { width, height } = this.scale;

    // A window can briefly report no size, for example while it is minimised.
    if (width <= 0 || height <= 0) {
      return;
    }

    const arenaBounds = this.getArenaBoundsOrThrow();

    arenaBounds.matchShape(width, height);
    fitCameraToArena(this, arenaBounds);
    this.arenaRenderer?.draw();
    this.playerController?.keepInArena();
  }

  private getPlayerControllerOrThrow(): PlayerController {
    if (!this.playerController) {
      throw new Error("PlayerController is required before weapon setup.");
    }

    return this.playerController;
  }

  private getAimControllerOrThrow(): AimController {
    if (!this.aimController) {
      throw new Error("AimController is required before weapon setup.");
    }

    return this.aimController;
  }

  private getPlayerProgressionControllerOrThrow(): PlayerProgressionController {
    if (!this.playerProgressionController) {
      throw new Error("PlayerProgressionController is required during a session.");
    }

    return this.playerProgressionController;
  }

  private getSkillControllerOrThrow(): SkillController {
    if (!this.skillController) {
      throw new Error("SkillController is required during a session.");
    }

    return this.skillController;
  }

  private getArenaBoundsOrThrow(): ArenaBounds {
    if (!this.arenaBounds) {
      throw new Error("ArenaBounds is required before session setup.");
    }

    return this.arenaBounds;
  }

  private getSelectedLevelIdOrThrow(): LevelId {
    if (!this.selectedLevelId) {
      throw new Error("Selected level is required during an active session.");
    }

    return this.selectedLevelId;
  }
}
