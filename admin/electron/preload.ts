import { contextBridge, ipcRenderer } from 'electron';

// The ONLY surface the renderer gets. No `fs`, `child_process`, `shell`, or
// raw `ipcRenderer` -- each method here forwards to exactly one handler in
// main.ts and nothing else. If a future feature needs a new native
// capability, it gets a new named method here, not a broadened one.
const carzIraqAdminBridge = {
  secureStorage: {
    isAvailable: (): Promise<boolean> => ipcRenderer.invoke('secure-storage:available'),
    getItem: (key: string): Promise<string | null> => ipcRenderer.invoke('secure-storage:get', key),
    setItem: (key: string, value: string): Promise<void> =>
      ipcRenderer.invoke('secure-storage:set', key, value),
    removeItem: (key: string): Promise<void> => ipcRenderer.invoke('secure-storage:remove', key),
  },
  app: {
    getVersion: (): Promise<string> => ipcRenderer.invoke('app:get-version'),
  },
} as const;

contextBridge.exposeInMainWorld('carzIraqAdmin', carzIraqAdminBridge);

export type CarzIraqAdminBridge = typeof carzIraqAdminBridge;
