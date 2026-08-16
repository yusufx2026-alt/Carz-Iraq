import type { CarzIraqAdminBridge } from '../../electron/preload';

declare global {
  interface Window {
    carzIraqAdmin: CarzIraqAdminBridge;
  }
}
