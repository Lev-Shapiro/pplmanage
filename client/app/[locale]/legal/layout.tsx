import type { ReactNode } from 'react';

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-canvas p-4 lg:p-8">
      <div className="w-full max-w-2xl py-12">{children}</div>
    </div>
  );
}
