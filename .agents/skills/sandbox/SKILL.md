---
name: sandbox
description: Create, adjust, validate or launch a Void Strike development sandbox preset for reproducing gameplay, enemy, skill or pickup behavior.
---

Write a small JSON preset in `sandbox/scenarios/<lowercase-slug>.json`. Use `"$schema": "../scenario.schema.json"` and a readable `name`. Read `sandbox/scenario.schema.json` for supported keys, IDs and limits. Start from `pickup-lab.json` or `dash-and-repair.json` when helpful. Preserve existing presets unless asked to update one.

- Omit unspecified overrides so changes to real game tuning carry through. Player stats are base values before skill stacks. Starting HP defaults to full and XP must be below the next level threshold.
- Each timeline row spawns one item immediately by default. Use count, startTimeMs and intervalMs. Seconds must be converted to milliseconds. Zero interval means simultaneous. Enemy start time is the start of the spawn warning.
- Schedule repair or xp directly for guaranteed pickups. Start below max HP for repair collection. For drop tests use healthDropChance between 0 and 1 on the enemy row. A full hull prevents a repair drop.
- No stage, wave, seed or position options. Multiple rows can use the same enemy with different stats. Only ranged enemies use volley overrides.

Validate with `pnpm sandbox <slug> --check`. When asked to run, check for an existing dev server first. If one is running, reopen Sandbox from the title menu to refresh presets. Otherwise run `pnpm sandbox <slug>`. Give the user the preset name and launch command. Gameplay uses R to restart and Esc to pause, then Edit scenario to change the setup.
