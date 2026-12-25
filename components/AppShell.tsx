'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';
import { WorkspaceSidebarShell } from './WorkspaceSidebar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isWorkspace =
    pathname.startsWith('/create') ||
    pathname.startsWith('/verify') ||
    pathname.startsWith('/audit');

  if (isWorkspace) {
    return <WorkspaceSidebarShell>{children}</WorkspaceSidebarShell>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#050505] text-[#F5F5F5]">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
