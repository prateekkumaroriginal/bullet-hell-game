import { execFileSync } from "node:child_process"
import { accessSync, constants, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"

const require = createRequire(import.meta.url)
const electronManifest = require.resolve("electron/package.json")
const electronDirectory = dirname(electronManifest)
const { version } = require(electronManifest)
const dist = join(electronDirectory, "dist")
const pathFile = join(electronDirectory, "path.txt")
const macExecutable = "Electron.app/Contents/MacOS/Electron"
const executable = {
  darwin: macExecutable,
  linux: "electron",
  freebsd: "electron",
  openbsd: "electron",
  win32: "electron.exe"
}[process.platform]

function runtimeReady() {
  try {
    accessSync(join(dist, executable), constants.X_OK)
    return readFileSync(join(dist, "version"), "utf8").trim().replace(/^v/, "") === version
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false
    throw error
  }
}

async function installRuntime() {
  console.log(`Preparing Electron ${version} for this checkout…`)
  if (process.platform !== "darwin") {
    execFileSync(process.execPath, [join(electronDirectory, "install.js")], {
      stdio: "inherit"
    })
    return
  }

  // Electron's JS extractor can exit successfully with only a partial macOS app.
  // Use its own downloader, cache and pinned checksums, then macOS's native extractor.
  const fromElectron = createRequire(electronManifest)
  const { downloadArtifact } = fromElectron("@electron/get")
  const archive = await downloadArtifact({
    version,
    artifactName: "electron",
    platform: process.platform,
    arch: process.arch,
    cacheRoot: process.env.electron_config_cache,
    checksums: fromElectron("./checksums.json")
  })
  execFileSync("/usr/bin/ditto", ["-x", "-k", archive, dist], { stdio: "inherit" })
}

if (!process.env.ELECTRON_EXEC_PATH) {
  if (!executable) throw new Error(`Unsupported Electron platform: ${process.platform}`)
  if (!runtimeReady()) {
    await installRuntime()
    if (!runtimeReady()) {
      throw new Error(`Electron ${version} installation is incomplete in ${dist}`)
    }
  }

  // electron-vite reads this file directly, bypassing Electron's on-demand installer.
  let recordedPath
  try {
    recordedPath = readFileSync(pathFile, "utf8")
  } catch (error) {
    if (error.code !== "ENOENT") throw error
  }
  if (recordedPath !== executable) writeFileSync(pathFile, executable)
}
