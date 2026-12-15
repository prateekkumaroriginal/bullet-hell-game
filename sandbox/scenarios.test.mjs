import assert from "node:assert/strict"
import { test } from "node:test"
import { readFile, readdir } from "node:fs/promises"
import { z } from "zod"
import { scenarioId, scenarioSchema } from "../src/shared/scenario.ts"
import { schedule } from "../src/renderer/src/sandbox/schedule.ts"

test("checked-in presets and autocomplete match the runtime schema", async () => {
  const schema = JSON.parse(await readFile("sandbox/scenario.schema.json", "utf8"))
  assert.deepEqual(schema, z.toJSONSchema(scenarioSchema))
  for (const file of await readdir("sandbox/scenarios")) {
    if (!file.endsWith(".json")) continue
    scenarioId.parse(file.replace(/\.json$/, ""))
    scenarioSchema.parse(JSON.parse(await readFile("sandbox/scenarios/" + file, "utf8")))
  }
})

test("invalid paths, unknown keys, unsafe counts and impossible odds are rejected", () => {
  for (const path of ["../save", "a/b", "a.json", ""]) assert.equal(scenarioId.safeParse(path).success, false)
  for (const row of [{ count: -1 }, { intervalMs: -1 }, { healthDropChance: 2 }, { typo: 1 }]) {
    assert.equal(scenarioSchema.safeParse({ name: "test", enemies: [{ type: "gunner", ...row }] }).success, false)
  }
})

test("rows catch up, defer on saturation and stop after the final spawn", () => {
  let full = true
  let enemies = 0
  let pickups = 0
  const tick = schedule([
    { row: { count: 3, startTimeMs: 100, intervalMs: 50 }, spawn: () => !full && ++enemies > 0 },
    { row: { count: 2, startTimeMs: 100 }, spawn: () => ++pickups > 0 }
  ])
  tick(99)
  assert.equal(pickups, 0)
  tick(100)
  assert.equal(enemies, 0)
  assert.equal(pickups, 2)
  full = false
  tick(175)
  assert.equal(enemies, 2)
  tick(175)
  assert.equal(enemies, 2)
  tick(200)
  tick(500)
  assert.equal(enemies, 3)
  assert.equal(pickups, 2)
})
