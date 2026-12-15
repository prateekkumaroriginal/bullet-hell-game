import { readFile, writeFile } from "node:fs/promises"
import { z } from "zod"
import { scenarioId, scenarioSchema } from "../src/shared/scenario.ts"

const [, , id, action] = process.argv
if (id === "--schema") {
  await writeFile("sandbox/scenario.schema.json", JSON.stringify(z.toJSONSchema(scenarioSchema), null, 2) + "\n")
} else {
  if (id) {
    scenarioId.parse(id)
    scenarioSchema.parse(JSON.parse(await readFile(`sandbox/scenarios/${id}.json`, "utf8")))
    process.env.VOID_SCENARIO = id
  }
  if (action !== "--check") {
    process.argv.splice(2, Infinity, "dev")
    await import("./start-electron.mjs")
  }
}
