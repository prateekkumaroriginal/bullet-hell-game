import { app, BrowserWindow } from "electron";
import { join } from "node:path";
import { installAppMenu } from "./app-menu";
import {
  ELECTRON_PAGE_ZOOM_FACTOR,
  ELECTRON_WINDOW_HEIGHT,
  ELECTRON_WINDOW_MIN_HEIGHT,
  ELECTRON_WINDOW_MIN_WIDTH,
  ELECTRON_WINDOW_WIDTH,
} from "./config/electron-window";
import { registerActiveRunSaveIpcHandlers } from "./ipc/active-run-save-ipc";
import { registerAppIpcHandlers } from "./ipc/app-ipc";
import { registerProfileSaveIpcHandlers } from "./ipc/profile-save-ipc";

const createMainWindow = (): void => {
  const mainWindow = new BrowserWindow({
    width: ELECTRON_WINDOW_WIDTH,
    height: ELECTRON_WINDOW_HEIGHT,
    minWidth: ELECTRON_WINDOW_MIN_WIDTH,
    minHeight: ELECTRON_WINDOW_MIN_HEIGHT,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, "../preload/index.mjs"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // Chromium remembers a page's zoom between launches, so clear a zoom saved
  // by an older version of the game.
  mainWindow.webContents.on("did-navigate", () => {
    mainWindow.webContents.setZoomFactor(ELECTRON_PAGE_ZOOM_FACTOR);
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
    return;
  }

  void mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
};

void app.whenReady().then(async () => {
  if (import.meta.env.DEV) {
    const { registerScenarios } = await import("./ipc/scenarios");
    registerScenarios();
  }
  installAppMenu();
  registerAppIpcHandlers();
  registerActiveRunSaveIpcHandlers();
  registerProfileSaveIpcHandlers();

  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
