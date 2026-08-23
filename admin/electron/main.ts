import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, ipcMain, safeStorage, shell } from 'electron';

// ----------------------------------------------------------------------------
// Secure session storage
// ----------------------------------------------------------------------------
// The renderer never touches the filesystem or an encryption API directly --
// it only calls the narrow bridge exposed by electron/preload.ts, which
// forwards to these handlers over IPC. Values are encrypted at rest with
// Electron's safeStorage (OS keychain on macOS, DPAPI on Windows, libsecret
// on Linux) before ever reaching disk, the desktop equivalent of the mobile
// app's expo-secure-store-backed LargeSecureStore. This is where the
// Supabase Auth session (access/refresh tokens) is persisted between
// launches -- never in localStorage, which is unencrypted on disk.
const secureStorePath = () => path.join(app.getPath('userData'), 'secure-store.json');

async function readStore(): Promise<Record<string, string>> {
  try {
    const raw = await fs.readFile(secureStorePath(), 'utf-8');
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

async function writeStore(store: Record<string, string>): Promise<void> {
  await fs.mkdir(path.dirname(secureStorePath()), { recursive: true });
  await fs.writeFile(secureStorePath(), JSON.stringify(store), 'utf-8');
}

ipcMain.handle('secure-storage:available', () => safeStorage.isEncryptionAvailable());

ipcMain.handle('secure-storage:get', async (_event, key: string) => {
  if (!safeStorage.isEncryptionAvailable()) return null;
  const store = await readStore();
  const encoded = store[key];
  if (!encoded) return null;
  try {
    return safeStorage.decryptString(Buffer.from(encoded, 'base64'));
  } catch {
    // Encrypted under a different OS user/keychain than the one now reading
    // it (e.g. restored from another machine's backup) -- treat as absent
    // rather than crashing; the caller falls back to "no session".
    return null;
  }
});

ipcMain.handle('secure-storage:set', async (_event, key: string, value: string) => {
  if (!safeStorage.isEncryptionAvailable()) return;
  const store = await readStore();
  store[key] = safeStorage.encryptString(value).toString('base64');
  await writeStore(store);
});

ipcMain.handle('secure-storage:remove', async (_event, key: string) => {
  const store = await readStore();
  delete store[key];
  await writeStore(store);
});

ipcMain.handle('app:get-version', () => app.getVersion());

// ----------------------------------------------------------------------------
// Window
// ----------------------------------------------------------------------------

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];

// Disable HTTP cache and clear stale cache directories in dev mode to prevent
// Chromium disk cache blockfile corruption errors during Vite HMR.
if (VITE_DEV_SERVER_URL) {
  app.commandLine.appendSwitch('disable-http-cache');
  try {
    const userDataPath = app.getPath('userData');
    const dirsToClear = ['Cache', 'GPUCache', 'Code Cache'];
    for (const dir of dirsToClear) {
      const dirPath = path.join(userDataPath, dir);
      if (fsSync.existsSync(dirPath)) {
        fsSync.rmSync(dirPath, { recursive: true, force: true });
      }
    }
  } catch {
    // Ignore errors if app.getPath or fsSync fails early in initialization
  }
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    title: 'Carz Iraq — Super Admin',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      // The renderer is an untrusted-by-default web page as far as Electron
      // is concerned; these three settings are what actually enforce that.
      // Never relax them to "make something work" -- fix the IPC bridge
      // instead. See docs/ARCHITECTURE.md's Electron security section.
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // Open external links (e.g. a "view on web" affordance, if ever added) in
  // the OS browser instead of navigating the admin window itself.
  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  if (VITE_DEV_SERVER_URL) {
    void win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    void win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
