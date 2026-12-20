import { emitGameplayCommand, GAMEPLAY_COMMANDS } from "@/game/events/gameplay-commands";
import { getLevelDefinition, getStageDefinition } from "@/game/config/stage-config";
import { run } from "@/sandbox/runtime";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ScreenButton, ScreenFrame, ScreenMenuGrid, ScreenTitle } from "./ScreenPrimitives";
import { quitToDesktop } from "./screen-actions";
import { SkillChip } from "./SkillCard";

export const PauseMenuScreen = () => {
  const wave = useGameUiStore((state) => state.wave);
  const learnedSkills = useGameUiStore((state) => state.learnedSkills);
  const selectedLevelId = useGameUiStore((state) => state.gameSession.selectedLevelId);
  // A sandbox run borrows a level only to start; it is not playing that level.
  const isSandbox = import.meta.env.DEV && run !== undefined;
  const level =
    selectedLevelId && !isSandbox ? getLevelDefinition(selectedLevelId) : null;
  const openOptions = useGameUiStore((state) => state.openOptions);

  return (
    <ScreenFrame className="pause-menu flex flex-col items-center justify-center">
      <div className="pause-menu__heading flex flex-col items-center">
        <ScreenTitle>PAUSED</ScreenTitle>
        <div className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.3em] text-slate-300">
          <span className="h-px w-10 bg-slate-600" />
          {level && `${getStageDefinition(level.stageId).name} · Level ${level.number} · `}
          Wave {wave.current}
          <span className="h-px w-10 bg-slate-600" />
        </div>
      </div>
      <ScreenMenuGrid>
        <ScreenButton
          autoFocus
          onClick={() => {
            emitGameplayCommand(GAMEPLAY_COMMANDS.RESUME_GAME, undefined);
          }}
        >
          RESUME
        </ScreenButton>
        <ScreenButton
          onClick={() => {
            emitGameplayCommand(GAMEPLAY_COMMANDS.RESTART_GAME, undefined);
          }}
        >
          {level ? "RESTART LEVEL" : "RESTART"}
        </ScreenButton>
        <ScreenButton onClick={openOptions}>OPTIONS</ScreenButton>
        <ScreenButton
          onClick={() => {
            emitGameplayCommand(GAMEPLAY_COMMANDS.RETURN_TO_MENU, undefined);
          }}
        >
          MAIN MENU
        </ScreenButton>
        <ScreenButton onClick={quitToDesktop}>QUIT TO DESKTOP</ScreenButton>
      </ScreenMenuGrid>
      {learnedSkills.length > 0 && (
        <div className="flex w-[min(44rem,calc(100vw-3rem))] flex-wrap justify-center gap-3">
          {learnedSkills.map((skill) => (
            <SkillChip
              key={skill.id}
              name={skill.name}
              skillId={skill.id}
              stackCount={skill.stackCount}
            />
          ))}
        </div>
      )}
    </ScreenFrame>
  );
};
