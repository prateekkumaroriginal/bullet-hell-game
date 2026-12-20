import { Menu, type MenuItemConstructorOptions } from "electron";

/**
 * Electron adds a default menu when an app sets none, and that menu is what
 * makes Cmd/Ctrl with +, - and 0 zoom the page. This is the same menu without
 * the zoom entries, so the shortcuts do nothing.
 */
export function installAppMenu(): void {
  const macAppMenu: MenuItemConstructorOptions[] =
    process.platform === "darwin" ? [{ role: "appMenu" }] : [];

  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...macAppMenu,
      { role: "fileMenu" },
      { role: "editMenu" },
      {
        label: "View",
        submenu: [
          { role: "reload" },
          { role: "forceReload" },
          { role: "toggleDevTools" },
          { type: "separator" },
          { role: "togglefullscreen" }
        ]
      },
      { role: "windowMenu" }
    ])
  );
}
