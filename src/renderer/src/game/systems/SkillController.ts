import Phaser from "phaser";
import {
  getSkillRuntimeModifiers,
  SKILL_CHOICE_COUNT,
  SKILL_DEFINITIONS,
  SKILL_MAX_STACK_COUNT,
  type SkillDefinition,
  type SkillId,
  type SkillRuntimeModifiers,
  type SkillStackState,
} from "../config/skill-config";
import { type GameplayController } from "./GameplayController";
import { type PlayerController } from "./PlayerController";

export type SkillChoice = {
  id: SkillId;
  name: string;
  summary: string;
  detail: string;
  stackCount: number;
  offeredAtLevel: number;
};

export type LearnedSkill = {
  id: SkillId;
  name: string;
  summary: string;
  stackCount: number;
};

export class SkillController implements GameplayController {
  private readonly stackCounts = new Map<SkillId, number>();
  /**
   * One object for the whole run. Systems read it every frame through a
   * getter, so learning a skill refills it in place instead of replacing it.
   */
  private readonly modifiers: SkillRuntimeModifiers;

  constructor(
    private readonly playerController: PlayerController,
    initialSkillStacks: readonly SkillStackState[] = [],
  ) {
    for (const skillStack of initialSkillStacks) {
      this.stackCounts.set(skillStack.skillId, skillStack.stackCount);
    }

    this.modifiers = getSkillRuntimeModifiers(initialSkillStacks);
  }

  get runtimeModifiers(): SkillRuntimeModifiers {
    return this.modifiers;
  }

  get learnedSkills(): readonly LearnedSkill[] {
    return SKILL_DEFINITIONS.flatMap((skill) => {
      const stackCount = this.stackCounts.get(skill.id) ?? 0;

      if (stackCount <= 0) {
        return [];
      }

      return [
        {
          id: skill.id,
          name: skill.name,
          summary: skill.summary,
          stackCount,
        },
      ];
    });
  }

  get skillStacks(): readonly SkillStackState[] {
    return SKILL_DEFINITIONS.flatMap((skill) => {
      const stackCount = this.stackCounts.get(skill.id) ?? 0;

      if (stackCount <= 0) {
        return [];
      }

      return [
        {
          skillId: skill.id,
          stackCount,
        },
      ];
    });
  }

  update(_: number): void {
    return;
  }

  createChoices(offeredAtLevel: number): SkillChoice[] {
    const availableSkills = SKILL_DEFINITIONS.filter(
      (skill) => (this.stackCounts.get(skill.id) ?? 0) < SKILL_MAX_STACK_COUNT,
    );

    return Phaser.Utils.Array.Shuffle([...availableSkills])
      .slice(0, SKILL_CHOICE_COUNT)
      .map((skill) => this.createChoice(skill, offeredAtLevel));
  }

  applySkill(skillId: SkillId): void {
    const previousStackCount = this.stackCounts.get(skillId) ?? 0;

    if (previousStackCount >= SKILL_MAX_STACK_COUNT) {
      return;
    }

    const previousMaxHealthBonus = this.modifiers.maxHealthBonus;

    this.stackCounts.set(skillId, previousStackCount + 1);
    // Recomputing from the stacks keeps this free of per-stat code, and a
    // skill pick happens a handful of times per run, so the cost is nothing.
    getSkillRuntimeModifiers(this.skillStacks, this.modifiers);

    // Most stats are read live each frame. Max health is the exception: the
    // ship stores its own health, so it has to be told when the cap rises.
    const maxHealthGain = this.modifiers.maxHealthBonus - previousMaxHealthBonus;

    if (maxHealthGain > 0) {
      this.playerController.increaseMaxHealth(maxHealthGain);
    }
  }

  destroy(): void {
    this.stackCounts.clear();
  }

  private createChoice(
    skill: SkillDefinition,
    offeredAtLevel: number,
  ): SkillChoice {
    return {
      id: skill.id,
      name: skill.name,
      summary: skill.summary,
      detail: skill.detail,
      stackCount: this.stackCounts.get(skill.id) ?? 0,
      offeredAtLevel,
    };
  }
}
