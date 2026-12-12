import { createRequire } from "node:module"
import { dirname, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import "./repair-electron-install.mjs"

// Terminals inside Electron-based editors can pass Node-only mode to the game.
delete process.env.ELECTRON_RUN_AS_NODE

// Run the installed CLI in this process so arguments and interrupt signals pass through.
const require = createRequire(import.meta.url)
const manifest = require.resolve("electron-vite/package.json")
const cli = resolve(dirname(manifest), require(manifest).bin["electron-vite"])
process.argv[1] = cli
await import(pathToFileURL(cli).href)
