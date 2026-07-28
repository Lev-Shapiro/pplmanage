'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/shared/cn';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}

export function Dialog({ open, onClose, title, closeLabel, children, className, footer }: DialogProps) {
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      panelRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" aria-label={closeLabel} onClick={onClose} className="fixed inset-0 bg-black/50" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className={cn(
          'relative z-10 max-h-[85vh] w-full max-w-[440px] overflow-y-auto rounded-card border border-border bg-surface shadow-card outline-none',
          className,
        )}
      >
        <div className="border-b border-border px-4 py-3">
          <h2 id={headingId} className="text-[15px] font-semibold text-ink">
            {title}
          </h2>
        </div>
        <div className="p-4">{children}</div>
        {footer && <div className="flex justify-end border-t border-border px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}
