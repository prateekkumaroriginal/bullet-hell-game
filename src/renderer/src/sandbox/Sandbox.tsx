import { ChevronRight, Undo2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useId, useEffect, useState, type ReactNode } from "react";
import { scenarioSchema, scenarioId, pickupTypes, type Scenario, type EnemyRow, type PickupRow } from "../../../shared/scenario";
import { ENEMY_DEFINITIONS, ENEMY_TYPE_IDS } from "@/game/config/enemy-config";
import { SKILL_DEFINITIONS, SKILL_MAX_STACK_COUNT } from "@/game/config/skill-config";
import { emitGameplayCommand, GAMEPLAY_COMMANDS } from "@/game/events/gameplay-commands";
import { GAME_SESSION_PHASES as phases } from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { enemyDefaults, playerDefaults, pickupDefaults, timing, label, type Fields } from "./fields";
import { run, initialState } from "./runtime";
import { editScenario, launch, useEditor } from "./store";
import "./sandbox.css";

const files = window.scenarioFiles;
const tabs = ["Timeline", "Player", "Skills", "Pickups"] as const;
const restart = () => emitGameplayCommand(GAMEPLAY_COMMANDS.RESTART_GAME, undefined);
const resume = () => emitGameplayCommand(GAMEPLAY_COMMANDS.RESUME_GAME, undefined);
const report = (error: unknown) => useEditor.setState({ error: String(error) });

export default function Sandbox({ children }: { children: ReactNode }) {
  const phase = useGameUiStore(state => state.gameSession.phase);
  const ready = useEditor(state => state.ready);
  const open = useEditor(state => state.open);
  const [pending, setPending] = useState(files?.launchId);

  useEffect(() => {
    if (!ready || !pending || !files) return;
    let cancelled = false;
    files.load(pending).then(data => {
      if (cancelled) return;
      useEditor.setState({ id: pending, draft: data });
      launch(data);
    }).catch(error => {
      if (!cancelled) {
        useEditor.setState({ open: true });
        report(error);
      }
    }).finally(() => { if (!cancelled) setPending(undefined); });
    return () => { cancelled = true; };
  }, [pending, ready]);

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!run || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "KeyR") restart();
      if (event.code === "Escape" && phase === phases.PAUSED) resume();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [phase]);

  if (pending) return null;
  if (open) return <Editor />;
  if (run && (phase === phases.PAUSED || phase === phases.GAME_OVER)) {
    return <div className="lab lab-pause">
      <span className="lab-kicker">Sandbox / {run.name}</span>
      <h1>{phase === phases.PAUSED ? "Paused" : "Run ended"}</h1>
      {phase === phases.PAUSED && <button className="primary" onClick={resume}>Resume</button>}
      <button onClick={restart}>Restart · R</button>
      <button onClick={editScenario}>Edit scenario</button>
    </div>;
  }
  return children;
}

function Field({ name, reset, children }: {
  name: string;
  reset?: () => void;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return <div className="lab-field">
    <div className="lab-caption">
      <label htmlFor={id}>{name}</label>
      {reset && <button className="lab-reset" type="button" aria-label={`Reset ${name} to default`} onClick={reset}>
        <Undo2 aria-hidden />
      </button>}
    </div>
    {children(id)}
  </div>;
}

function Options({ id, value, change, children }: {
  id: string;
  value: string;
  change: (value: string) => void;
  children: ReactNode;
}) {
  return <Select value={value} onValueChange={change}>
    <SelectTrigger id={id}><SelectValue /></SelectTrigger>
    <SelectContent className="dark lab-options" position="popper" align="start">
      {children}
    </SelectContent>
  </Select>;
}

type NumbersProps = {
  fields: Fields;
  values?: Record<string, unknown>;
  change: (patch: Record<string, number | undefined>) => void;
};
function Numbers({ fields, values, change }: NumbersProps) {
  return <div className="lab-fields">{Object.entries(fields).map(([key, fallback]) =>
    <Field key={key} name={label(key)}
      reset={values?.[key] === undefined ? undefined : () => change({ [key]: undefined })}>
      {id => <input id={id} type="number" step="any" min={0} placeholder={String(fallback)}
        value={String(values?.[key] ?? "")}
        onChange={event => change({ [key]: event.target.value === "" ? undefined : event.target.valueAsNumber })} />}
    </Field>
  )}</div>;
}

function Timeline({ data, update }: { data: Scenario; update: (patch: Partial<Scenario>) => void }) {
  const group = (kind: "enemies" | "pickups") => {
    const rows = data[kind] ?? [];
    const enemy = kind === "enemies";
    const choices = enemy ? Object.values(ENEMY_TYPE_IDS) : pickupTypes;
    const replace = (index: number, row?: EnemyRow | PickupRow) => {
      const next = [...rows];
      if (!row) next.splice(index, 1);
      else next[index] = row;
      update({ [kind]: next });
    };
    return <section>
      <header><h2>{enemy ? "Enemies" : "Pickups"}</h2>
        <button onClick={() => replace(rows.length, { type: choices[0] })}>+ Add {enemy ? "enemy" : "pickup"}</button>
      </header>
      {!rows.length && <p>{enemy ? "No enemies scheduled." : "Add pickups to spawn them without a kill."}</p>}
      {rows.map((row, index) => <article key={index}>
        <div className="lab-row">
          <Field name="Type">{id => <Options id={id} value={row.type} change={selected => {
            const type = choices.find(value => value === selected);
            if (type) replace(index, { type, count: row.count, startTimeMs: row.startTimeMs, intervalMs: row.intervalMs });
          }}>{choices.map(type => <SelectItem key={type} value={type}>
            {type === "repair" ? "Repair" : type === "xp" ? "XP" : ENEMY_DEFINITIONS[type].name}
          </SelectItem>)}</Options>}</Field>
          <Numbers fields={timing} values={row} change={patch => replace(index, { ...row, ...patch })} />
          <button onClick={() => replace(index)}>Remove</button>
        </div>
        {row.type !== "repair" && row.type !== "xp" && <details>
          <summary><ChevronRight aria-hidden />Enemy stats &amp; drops</summary>
          <Numbers fields={enemyDefaults(row.type)} values={row} change={patch => replace(index, { ...row, ...patch })} />
          <p>Repair chance ranges from 0 to 1. A full hull blocks repair drops.</p>
        </details>}
      </article>)}
    </section>;
  };
  return <>{group("enemies")}{group("pickups")}</>;
}

function Editor() {
  const { draft, id, ready, error, dirty } = useEditor();
  const [tab, select] = useState<typeof tabs[number]>("Timeline");
  const [ids, setIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const refresh = async () => { if (files) setIds(await files.list()); };
  useEffect(() => { void refresh().catch(report); }, []);

  const [confirmation, confirm] = useState<{
    action: "Discard" | "Delete";
    description: string;
    proceed: () => void | Promise<void>;
  }>();
  function changePreset(proceed: () => void | Promise<void>) {
    if (dirty) confirm({ action: "Discard", description: "Your unsaved scenario changes will be lost.", proceed });
    else void perform(proceed);
  }
  function update(patch: Partial<Scenario>) {
    setMessage("");
    useEditor.setState({ draft: { ...draft, ...patch }, dirty: true, error: "" });
  }
  function validated() {
    const result = scenarioSchema.safeParse(draft);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw Error(issue.path.join(" / ") + " — " + issue.message);
    }
    initialState(result.data);
    return result.data;
  }
  async function perform(action: () => Promise<void> | void) {
    setBusy(true);
    setMessage("");
    useEditor.setState({ error: "" });
    try { await action(); } catch (error) { report(error); } finally { setBusy(false); }
  }
  async function save() {
    if (!files) return;
    const data = validated();
    const slug = id || data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!scenarioId.safeParse(slug).success) throw Error("Use a shorter name with English letters or numbers.");
    if (!id && ids.includes(slug)) throw Error("Name already taken. Choose another name.");
    await files.save(slug, data, Boolean(id));
    useEditor.setState({ id: slug, dirty: false });
    await refresh();
    setMessage("Saved · " + slug);
  }
  const reset = (draft: Scenario, id = "", dirty = false) => {
    useEditor.setState({ draft, id, dirty, error: "" });
    setMessage("");
    select("Timeline");
  };
  return <fieldset disabled={busy} className="lab" onKeyDown={event => event.stopPropagation()}>
    <aside>
      <span className="lab-kicker">Void Strike / Dev</span>
      <h1>Sandbox</h1>
      <button onClick={() => changePreset(() => reset({ name: "New scenario" }))}>+ New scenario</button>
      <span className="lab-kicker">Presets</span>
      <nav>{ids.map(key => <button key={key} aria-pressed={id === key}
        onClick={() => changePreset(async () => { if (files) reset(await files.load(key), key); })}>{key}</button>)}</nav>
      <button onClick={() => useEditor.setState({ open: false })}>Main menu</button>
    </aside>
    <div className="lab-panel">
      <header>
        <input className="lab-name" aria-label="Scenario name" value={draft.name} onChange={event => update({ name: event.target.value })} />
        {id && <button onClick={() => reset({ ...draft, name: draft.name + " copy" }, "", true)}>Duplicate</button>}
        {id && <button onClick={() => confirm({
          action: "Delete",
          description: `This will permanently delete “${id}” and discard any unsaved changes.`,
          proceed: async () => {
            if (!files) return;
            await files.remove(id);
            reset({ name: "New scenario" });
            await refresh();
          }
        })}>Delete</button>}
        <button disabled={!files} onClick={() => perform(save)}>{dirty ? "Save *" : "Save"}</button>
      </header>
      <div className="lab-tabs">{tabs.map(name =>
        <button key={name} aria-pressed={name === tab} onClick={() => select(name)}>{name}</button>)}</div>
      <div className="lab-body" key={tab}>
        {tab === "Timeline" && <Timeline data={draft} update={update} />}
        {tab === "Player" && <section><h2>Ship &amp; weapons</h2>
          <Numbers fields={playerDefaults} values={draft.player} change={patch => update({ player: { ...draft.player, ...patch } })} />
          <label className="lab-check"><Switch checked={draft.player?.invincible ?? false}
            onCheckedChange={invincible => update({ player: { ...draft.player, invincible } })} />Invincible</label>
          <p>Skills apply on top of these values. Zero bullet cooldown fires once per frame.</p>
        </section>}
        {tab === "Skills" && <section><h2>Starting skills</h2>
          <p>Choose None or 1 to {SKILL_MAX_STACK_COUNT} stacks per skill.</p>
          <div className="lab-fields">{SKILL_DEFINITIONS.map(skill =>
            <Field key={skill.id} name={skill.name} reset={!draft.skills?.[skill.id] ? undefined : () => {
              const skills = { ...draft.skills };
              delete skills[skill.id];
              update({ skills });
            }}>
              {id => <Options id={id} value={String(draft.skills?.[skill.id] ?? 0)}
                change={value => update({ skills: { ...draft.skills, [skill.id]: Number(value) } })}>
                {Array.from({ length: SKILL_MAX_STACK_COUNT + 1 }, (_, n) =>
                  <SelectItem key={n} value={String(n)}>{n === 0 ? "None" : String(n)}</SelectItem>)}
              </Options>}
            </Field>)}</div>
        </section>}
        {tab === "Pickups" && <section><h2>Repair &amp; experience</h2>
          <Numbers fields={pickupDefaults} values={draft.pickupSettings} change={patch => update({ pickupSettings: { ...draft.pickupSettings, ...patch } })} />
          <p>Applies to scheduled pickups and enemy drops. Set drop chances per enemy on the timeline.</p>
        </section>}
      </div>
      <footer>
        <p role="status" className={error ? "lab-error" : ""}>{error || message || "Blank fields use the game defaults. Times are in milliseconds."}</p>
        <button className="primary" disabled={!ready} onClick={() => perform(() => launch(validated()))}>Run scenario</button>
      </footer>
    </div>
    <Dialog open={!!confirmation} onOpenChange={open => { if (!open) confirm(undefined); }}>
      {confirmation && <DialogContent className="lab-confirm" showCloseButton={false}>
        <DialogTitle>{confirmation.action === "Delete" ? "Delete scenario?" : "Discard changes?"}</DialogTitle>
        <DialogDescription>{confirmation.description}</DialogDescription>
        <div className="lab-actions">
          <button onClick={() => confirm(undefined)}>Cancel</button>
          <button className="primary" onClick={() => {
            confirm(undefined);
            void perform(confirmation.proceed);
          }}>{confirmation.action}</button>
        </div>
      </DialogContent>}
    </Dialog>
  </fieldset>;
}
