import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import {
  ENEMY_DEFINITIONS,
  ENEMY_SPRITE_DEFINITIONS,
  type EnemyDefinition,
  type EnemyTypeId
} from "@/game/config/enemy-config";
import { getSkillStatLabel } from "@/game/config/skill-card-config";
import {
  SKILL_DEFINITION_BY_ID,
  SKILL_DEFINITIONS,
  SKILL_MAX_STACK_COUNT,
  type SkillDefinition,
  type SkillId
} from "@/game/config/skill-config";
import { loadProfileSave } from "@/game/save/profile-save-service";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { cn } from "@/lib/utils";
import { SkillArt } from "./SkillArt";
import { SKILL_ACCENT_BY_ID } from "./SkillCard";
import { ScreenButton, ScreenTitle } from "./ScreenPrimitives";

const ARCHIVE_TABS = {
  ENEMIES: "enemies",
  SKILLS: "skills"
} as const;

type ArchiveTab = (typeof ARCHIVE_TABS)[keyof typeof ARCHIVE_TABS];

const ENEMY_DEFINITION_LIST = Object.values(ENEMY_DEFINITIONS);
const FIRST_ENEMY_ID = ENEMY_DEFINITION_LIST[0].id;
const FIRST_SKILL_ID = SKILL_DEFINITIONS[0].id;

/**
 * ScreenButton focuses itself on hover so menus can be driven by keyboard.
 * The archive is mouse-only, so drop that focus again when the pointer
 * leaves; otherwise the button stays filled as if still hovered.
 */
const blurOnPointerLeave = (event: MouseEvent<HTMLButtonElement>): void => {
  event.currentTarget.blur();
};

const EnemySprite = ({
  className,
  enemy
}: {
  className?: string;
  enemy: EnemyDefinition;
}) => (
  <img
    alt=""
    aria-hidden="true"
    className={cn("object-contain", className)}
    data-enemy={enemy.id}
    draggable={false}
    src={ENEMY_SPRITE_DEFINITIONS[enemy.id].previewUrl}
  />
);

/** One entry in the grid. Hover only highlights; a click opens the entry. */
const ArchiveTile = ({
  children,
  isLocked,
  isSelected,
  label,
  onSelect
}: {
  children: ReactNode;
  isLocked: boolean;
  isSelected: boolean;
  label: string;
  onSelect: () => void;
}) => (
  <button
    aria-label={isLocked ? "Undiscovered archive entry" : label}
    aria-pressed={isSelected}
    className="archive-tile game-panel flex min-h-36 cursor-pointer flex-col items-center justify-between gap-3 px-3 py-4 outline-none"
    data-selected={isSelected}
    disabled={isLocked}
    onClick={onSelect}
    type="button"
  >
    {children}
    <span className="archive-tile__name text-center text-sm font-bold uppercase italic tracking-[0.08em]">
      {isLocked ? "???" : label}
    </span>
  </button>
);

const LockIcon = ({ className }: { className?: string }) => (
  <span
    className={cn(
      "grid place-items-center bg-white/5 text-zinc-500 [clip-path:polygon(25%_0,100%_0,75%_100%,0_100%)]",
      className
    )}
  >
    <LockKeyhole className="size-1/3 stroke-[1.75]" />
  </span>
);

const DetailEyebrow = ({ children }: { children: ReactNode }) => (
  <span className="text-xs font-bold uppercase tracking-[0.3em] text-[var(--game-accent)]">
    {children}
  </span>
);

const DetailName = ({ children }: { children: ReactNode }) => (
  <h2 className="flex flex-col gap-4 text-5xl font-bold uppercase italic leading-[0.9] tracking-[0.02em] text-[var(--game-ink)] after:h-1.5 after:w-16 after:-skew-x-12 after:bg-[var(--game-accent)] after:content-[''] max-xl:text-4xl">
    {children}
  </h2>
);

const StatRows = ({
  rows
}: {
  rows: readonly { label: string; value: string; isDanger?: boolean }[];
}) => (
  <div className="flex flex-col">
    {rows.map((row) => (
      <div
        className="flex items-center justify-between gap-8 border-b border-white/5 py-3 last:border-b-0"
        key={row.label}
      >
        <span className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-400">
          {row.label}
        </span>
        <span
          className={cn(
            "text-right text-xl font-bold uppercase italic text-[var(--game-ink)]",
            row.isDanger && "text-rose-400"
          )}
        >
          {row.value}
        </span>
      </div>
    ))}
  </div>
);

const LockedDetail = ({ message }: { message: string }) => (
  <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
    <LockIcon className="h-24 w-32" />
    <div className="flex flex-col gap-2">
      <span className="text-3xl font-bold uppercase italic tracking-[0.08em] text-zinc-500">
        Undiscovered
      </span>
      <span className="text-sm font-semibold text-zinc-500">{message}</span>
    </div>
  </div>
);

const EnemyDetail = ({ enemy }: { enemy: EnemyDefinition }) => (
  <div className="flex h-full flex-col gap-6">
    <div className="flex flex-1 items-center gap-8 max-lg:flex-col max-lg:items-start">
      <div className="grid aspect-square w-[min(42%,16rem)] shrink-0 place-items-center max-lg:w-40">
        <EnemySprite className="archive-enemy size-[80%]" enemy={enemy} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <DetailEyebrow>Enemy intel</DetailEyebrow>
        <DetailName>{enemy.name}</DetailName>
        <p className="text-base font-medium leading-7 text-zinc-300">
          {enemy.intel.description}
        </p>
      </div>
    </div>
    <StatRows
      rows={[
        { label: "Speed", value: enemy.intel.speed },
        { label: "Behavior", value: enemy.intel.behavior },
        { label: "Threat", value: enemy.intel.threat, isDanger: true }
      ]}
    />
  </div>
);

const SkillDetail = ({ skill }: { skill: SkillDefinition }) => (
  <div
    className="flex h-full flex-col gap-6"
    data-skill-accent={SKILL_ACCENT_BY_ID[skill.id]}
  >
    <div className="flex flex-1 items-center gap-8 max-lg:flex-col max-lg:items-start">
      <span className="archive-skill-icon grid aspect-square w-[min(36%,13rem)] shrink-0 place-items-center max-lg:w-32">
        <SkillArt className="size-full" skillId={skill.id} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <DetailEyebrow>Skill record</DetailEyebrow>
        <DetailName>{skill.name}</DetailName>
        <span className="text-lg font-bold text-[var(--game-ink)]">
          {skill.summary}
        </span>
        <p className="text-base font-medium leading-7 text-zinc-300">
          {skill.detail}
        </p>
      </div>
    </div>
    <StatRows
      rows={[
        { label: "Per rank", value: getSkillStatLabel(skill.id) },
        { label: "Max rank", value: `${SKILL_MAX_STACK_COUNT}` }
      ]}
    />
  </div>
);

export const ArchiveScreen = () => {
  const [activeTab, setActiveTab] = useState<ArchiveTab>(ARCHIVE_TABS.ENEMIES);
  const [discoveredEnemyIds, setDiscoveredEnemyIds] = useState<readonly EnemyTypeId[]>([]);
  const [unlockedSkillIds, setUnlockedSkillIds] = useState<readonly SkillId[]>([]);
  const [selectedEnemyId, setSelectedEnemyId] = useState<EnemyTypeId>(FIRST_ENEMY_ID);
  const [selectedSkillId, setSelectedSkillId] = useState<SkillId>(FIRST_SKILL_ID);
  const setGameSessionPhase = useGameUiStore((state) => state.setGameSessionPhase);

  useEffect(() => {
    let isMounted = true;

    void loadProfileSave().then((result) => {
      if (!isMounted || !result.ok) {
        return;
      }

      setDiscoveredEnemyIds(result.save.discoveredEnemyIds);
      setUnlockedSkillIds(result.save.unlockedSkillIds);
      setSelectedEnemyId(result.save.discoveredEnemyIds[0] ?? FIRST_ENEMY_ID);
      setSelectedSkillId(result.save.unlockedSkillIds[0] ?? FIRST_SKILL_ID);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const isEnemyTab = activeTab === ARCHIVE_TABS.ENEMIES;
  const isSelectedEnemyUnlocked = discoveredEnemyIds.includes(selectedEnemyId);
  const isSelectedSkillUnlocked = unlockedSkillIds.includes(selectedSkillId);
  const detailKey = isEnemyTab ? selectedEnemyId : selectedSkillId;

  return (
    <section className="relative z-10 flex h-full flex-col gap-6 px-[6vw] py-8 max-md:px-4 max-md:py-4">
      <header className="flex items-end justify-between gap-6">
        <ScreenTitle className="items-start text-left">ARCHIVE</ScreenTitle>
        <span className="text-sm font-bold uppercase italic tracking-[0.2em] text-zinc-400">
          {isEnemyTab
            ? `${discoveredEnemyIds.length} / ${ENEMY_DEFINITION_LIST.length} discovered`
            : `${unlockedSkillIds.length} / ${SKILL_DEFINITIONS.length} unlocked`}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 gap-6 max-lg:flex-col">
        <div className="flex min-h-0 flex-[0.9] flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            <ScreenButton
              onMouseLeave={blurOnPointerLeave}
              className="data-[active=true]:text-[var(--game-void)]"
              data-active={isEnemyTab}
              onClick={() => setActiveTab(ARCHIVE_TABS.ENEMIES)}
            >
              ENEMIES
            </ScreenButton>
            <ScreenButton
              onMouseLeave={blurOnPointerLeave}
              className="data-[active=true]:text-[var(--game-void)]"
              data-active={!isEnemyTab}
              onClick={() => setActiveTab(ARCHIVE_TABS.SKILLS)}
            >
              SKILLS
            </ScreenButton>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-3 content-start gap-3 overflow-y-auto max-xl:grid-cols-2 max-lg:grid-cols-5 max-md:grid-cols-3">
            {isEnemyTab
              ? ENEMY_DEFINITION_LIST.map((enemy) => {
                  const isLocked = !discoveredEnemyIds.includes(enemy.id);

                  return (
                    <ArchiveTile
                      isLocked={isLocked}
                      isSelected={!isLocked && selectedEnemyId === enemy.id}
                      key={enemy.id}
                      label={enemy.name}
                      onSelect={() => setSelectedEnemyId(enemy.id)}
                    >
                      {isLocked ? (
                        <LockIcon className="h-20 w-24" />
                      ) : (
                        <EnemySprite className="size-20" enemy={enemy} />
                      )}
                    </ArchiveTile>
                  );
                })
              : SKILL_DEFINITIONS.map((skill) => {
                  const isLocked = !unlockedSkillIds.includes(skill.id);

                  return (
                    <ArchiveTile
                      isLocked={isLocked}
                      isSelected={!isLocked && selectedSkillId === skill.id}
                      key={skill.id}
                      label={skill.name}
                      onSelect={() => setSelectedSkillId(skill.id)}
                    >
                      {isLocked ? (
                        <LockIcon className="h-20 w-24" />
                      ) : (
                        <span
                          className="archive-skill-icon grid size-20 place-items-center"
                          data-skill-accent={SKILL_ACCENT_BY_ID[skill.id]}
                        >
                          <SkillArt className="size-full" skillId={skill.id} />
                        </span>
                      )}
                    </ArchiveTile>
                  );
                })}
          </div>
        </div>

        <div className="game-panel min-h-0 flex-[1.1] overflow-y-auto p-8 max-md:p-5">
          <div className="archive-detail h-full" key={`${activeTab}-${detailKey}`}>
            {isEnemyTab ? (
              isSelectedEnemyUnlocked ? (
                <EnemyDetail enemy={ENEMY_DEFINITIONS[selectedEnemyId]} />
              ) : (
                <LockedDetail message="Encounter this enemy to reveal its archive entry." />
              )
            ) : isSelectedSkillUnlocked ? (
              <SkillDetail skill={SKILL_DEFINITION_BY_ID[selectedSkillId]} />
            ) : (
              <LockedDetail message="Choose this skill to reveal its archive entry." />
            )}
          </div>
        </div>
      </div>

      <footer className="flex">
        <ScreenButton
          onMouseLeave={blurOnPointerLeave}
          className="w-[min(16rem,calc(100vw-3rem))]"
          onClick={() => setGameSessionPhase(GAME_SESSION_PHASES.IDLE)}
        >
          BACK
        </ScreenButton>
      </footer>
    </section>
  );
};
