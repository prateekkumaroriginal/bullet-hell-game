import { create } from "zustand";
import type { Scenario } from "../../../shared/scenario";
import { DEFAULT_LEVEL_ID } from "@/game/config/stage-config";
import { emitGameplayCommand, GAMEPLAY_COMMANDS } from "@/game/events/gameplay-commands";
import { initialState, setRun } from "./runtime";

type EditorState = {
  dirty: boolean;
  ready: boolean;
  open: boolean;
  draft: Scenario;
  id: string;
  error: string;
};

export const useEditor = /* @__PURE__ */ create<EditorState>(() => ({
  dirty: false, ready: false, open: false, draft: { name: "New scenario" }, id: "", error: ""
}));

export function launch(data: Scenario) {
  initialState(data);
  if (!useEditor.getState().ready) throw Error("The arena is still loading.");
  setRun(data);
  useEditor.setState({ open: false, draft: data, error: "" });
  emitGameplayCommand(GAMEPLAY_COMMANDS.START_GAME, { selectedLevelId: DEFAULT_LEVEL_ID });
}

export function editScenario() {
  emitGameplayCommand(GAMEPLAY_COMMANDS.RETURN_TO_MENU, undefined);
  setRun();
  useEditor.setState({ open: true });
}
