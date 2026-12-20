# Development sandbox

Open **Sandbox** on the development title screen or run `pnpm sandbox pickup-lab` to jump into a preset. Use **R** to restart and **Esc** to pause. Choose **Edit scenario** to change the starting conditions. Runs continue after the last event until you leave or die. They do not update checkpoints or unlocks.

Each boss has a preset: `warden-fight`, `bastion-fight`, `cinder-fight` and `void-heart-fight`. The player starts at the level and XP they would have when reaching that boss in its level, with one skill per level gained.

Save writes a file in [scenarios](./scenarios). Duplicate creates a new draft. Save it to keep the copy. Editing a saved name keeps its original filename. Run uses the current draft without saving it.

For an agent, try “$sandbox create a wounded player with five Gunners starting at two seconds, one every half second, and a guaranteed repair at four seconds.”

## Timing and tuning

- Each row schedules one spawn at time zero unless you specify otherwise. Times use gameplay milliseconds, excluding pauses and skill selection. Enemy warnings start at the scheduled time. A boss is announced first, and the game stays frozen until the announcement ends. Full pools defer scheduled spawns until space opens.
- Speeds use pixels per second. Bullet scale affects the sprite and collision radius. Zero fire cooldown means one shot per game update. Base stats apply before skills.
- The repair drop chance is a fraction between 0 and 1. Normal drops require missing HP. Scheduled pickups bypass the drop roll. XP value in pickup settings overrides individual enemy values.
- Blank fields inherit game defaults. The editor reads enemy and skill definitions from the game. For new tuning options, update the shared Zod schema, editor fields and runtime together. Regenerate autocomplete with `pnpm sandbox --schema`.
- Validate a preset with `pnpm sandbox dash-and-repair --check`. Run regression checks with `node --test sandbox/*.test.mjs`.
