import { Outlet } from 'react-router-dom';

import { useNotificationRealtime } from '@/features/notifications/useNotificationRealtime';

import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function AppLayout() {
  useNotificationRealtime();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
