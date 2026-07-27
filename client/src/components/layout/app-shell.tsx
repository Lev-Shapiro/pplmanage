import type { ReactNode } from 'react';
import { RequestTimeOffProvider } from '@/components/time-off/request-time-off-dialog';
import { SidebarNav } from './sidebar-nav';
import { MobileNav } from './mobile-nav';
import { TopNavbar } from './top-navbar';

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <RequestTimeOffProvider>
      <div className="flex min-h-screen flex-1 flex-col">
        <TopNavbar />
        <MobileNav />
        <div className="flex flex-1 flex-col lg:flex-row">
          <SidebarNav />
          <main className="flex flex-1 flex-col bg-canvas">{children}</main>
        </div>
      </div>
    </RequestTimeOffProvider>
  );
}
