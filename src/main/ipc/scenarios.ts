import { ipcMain } from "electron";
import { lstat, mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { MAX_SCENARIO_BYTES, scenarioId, scenarioSchema } from "../../shared/scenario";

const directory = join(process.cwd(), "sandbox", "scenarios");
const pathFor = (id: unknown) => join(directory, scenarioId.parse(id) + ".json");

export function registerScenarios() {
  ipcMain.handle("scenario:list", async () => {
    await mkdir(directory, { recursive: true });
    return (await readdir(directory, { withFileTypes: true }))
      .filter(file => file.isFile() && file.name.endsWith(".json"))
      .map(file => file.name.replace(/\.json$/, ""))
      .filter(id => scenarioId.safeParse(id).success).sort();
  });
  ipcMain.handle("scenario:load", async (_, id: unknown) => {
    const path = pathFor(id);
    const stat = await lstat(path);
    if (!stat.isFile() || stat.size > MAX_SCENARIO_BYTES) throw Error("Invalid scenario file");
    return scenarioSchema.parse(JSON.parse(await readFile(path, "utf8")));
  });
  ipcMain.handle("scenario:save", async (_, id: unknown, input: unknown, replace: unknown) => {
    const path = pathFor(id);
    const data = { ...scenarioSchema.parse(input), $schema: "../scenario.schema.json" };
    const json = JSON.stringify(data, null, 2) + "\n";
    if (Buffer.byteLength(json) > MAX_SCENARIO_BYTES) throw Error("Scenario too large");
    await mkdir(directory, { recursive: true });
    if (replace !== true) return writeFile(path, json, { flag: "wx" });
    const temp = join(directory, randomUUID() + ".tmp");
    try {
      await writeFile(temp, json, { flag: "wx" });
      await rename(temp, path);
    } finally {
      await unlink(temp).catch(() => {});
    }
  });
  ipcMain.handle("scenario:remove", (_, id: unknown) => unlink(pathFor(id)));
}
