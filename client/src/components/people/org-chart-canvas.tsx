'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Crosshair, Expand, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

const MIN_SCALE = 0.02;
const MAX_SCALE = 2.5;
const FIT_MARGIN = 0.92;
const WHEEL_ZOOM_SENSITIVITY = 0.0015;
const BUTTON_ZOOM_STEP = 1.2;
const TOP_INSET = 48;
const INTERACTIVE_NODE_SELECTOR =
  'button, a[href], input, select, textarea, [role="button"], [role="link"], [contenteditable="true"], [tabindex]:not([tabindex^="-"])';

interface CanvasTransform {
  scale: number;
  x: number;
  y: number;
}

export interface OrgChartCanvasHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
  center: () => void;
  centerOnPoint: (x: number, y: number) => void;
  toggleFullscreen: () => void;
}

export interface OrgChartInitialFocus {
  worldX: number;
  worldY: number;
  scale: number;
}

export interface OrgChartCanvasProps {
  contentWidth: number;
  contentHeight: number;
  initialFocus?: OrgChartInitialFocus;
  children: ReactNode;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export const OrgChartCanvas = forwardRef<OrgChartCanvasHandle, OrgChartCanvasProps>(function OrgChartCanvas(
  { contentWidth, contentHeight, initialFocus, children },
  ref,
) {
  const t = useTranslations('OrgChart');
  const viewportRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<CanvasTransform>({ scale: 1, x: 0, y: 0 });
  const panRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(
    null,
  );
  const userAdjustedViewportRef = useRef(false);

  const fitToContent = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (contentWidth <= 0 || contentHeight <= 0) return;
    const rect = viewport.getBoundingClientRect();
    const scale = clamp(
      Math.min(rect.width / contentWidth, rect.height / contentHeight) * FIT_MARGIN,
      MIN_SCALE,
      MAX_SCALE,
    );
    setTransform({
      scale,
      x: (rect.width - contentWidth * scale) / 2,
      y: (rect.height - contentHeight * scale) / 2,
    });
  }, [contentWidth, contentHeight]);

  const fit = useCallback(() => {
    userAdjustedViewportRef.current = false;
    fitToContent();
  }, [fitToContent]);

  const center = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    userAdjustedViewportRef.current = true;
    const rect = viewport.getBoundingClientRect();
    setTransform((current) => ({
      ...current,
      x: (rect.width - contentWidth * current.scale) / 2,
      y: (rect.height - contentHeight * current.scale) / 2,
    }));
  }, [contentWidth, contentHeight]);

  const centerOnPoint = useCallback((worldX: number, worldY: number) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    userAdjustedViewportRef.current = true;
    const rect = viewport.getBoundingClientRect();
    setTransform((current) => ({
      ...current,
      x: rect.width / 2 - worldX * current.scale,
      y: rect.height / 2 - worldY * current.scale,
    }));
  }, []);

  const zoomAtViewportPoint = useCallback((pointerX: number, pointerY: number, factor: number) => {
    userAdjustedViewportRef.current = true;
    setTransform((current) => {
      const nextScale = clamp(current.scale * factor, MIN_SCALE, MAX_SCALE);
      const worldX = (pointerX - current.x) / current.scale;
      const worldY = (pointerY - current.y) / current.scale;
      return {
        scale: nextScale,
        x: pointerX - worldX * nextScale,
        y: pointerY - worldY * nextScale,
      };
    });
  }, []);

  const zoomIn = useCallback(() => {
    const rect = viewportRef.current?.getBoundingClientRect();
    zoomAtViewportPoint(rect ? rect.width / 2 : 0, rect ? rect.height / 2 : 0, BUTTON_ZOOM_STEP);
  }, [zoomAtViewportPoint]);

  const zoomOut = useCallback(() => {
    const rect = viewportRef.current?.getBoundingClientRect();
    zoomAtViewportPoint(rect ? rect.width / 2 : 0, rect ? rect.height / 2 : 0, 1 / BUTTON_ZOOM_STEP);
  }, [zoomAtViewportPoint]);

  const toggleFullscreen = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void viewport.requestFullscreen();
    }
  }, []);

  useImperativeHandle(
    ref,
    () => ({ zoomIn, zoomOut, fit, center, centerOnPoint, toggleFullscreen }),
    [zoomIn, zoomOut, fit, center, centerOnPoint, toggleFullscreen],
  );

  useEffect(() => {
    if (userAdjustedViewportRef.current) return;
    if (!initialFocus) {
      fitToContent();
      return;
    }
    const viewport = viewportRef.current;
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    setTransform({
      scale: initialFocus.scale,
      x: rect.width / 2 - initialFocus.worldX * initialFocus.scale,
      y: TOP_INSET - initialFocus.worldY * initialFocus.scale,
    });
  }, [fitToContent, initialFocus]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;
      const factor = Math.exp(-event.deltaY * WHEEL_ZOOM_SENSITIVITY);
      zoomAtViewportPoint(pointerX, pointerY, factor);
    };
    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewport.removeEventListener('wheel', handleWheel);
    };
  }, [zoomAtViewportPoint]);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      if (event.target instanceof Element && event.target.closest(INTERACTIVE_NODE_SELECTOR)) return;
      panRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: transform.x,
        originY: transform.y,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [transform.x, transform.y],
  );

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const pan = panRef.current;
    if (!pan || pan.pointerId !== event.pointerId) return;
    const dx = event.clientX - pan.startX;
    const dy = event.clientY - pan.startY;
    if (dx !== 0 || dy !== 0) {
      userAdjustedViewportRef.current = true;
    }
    setTransform((current) => ({
      ...current,
      x: pan.originX + dx,
      y: pan.originY + dy,
    }));
  }, []);

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (panRef.current?.pointerId === event.pointerId) {
      panRef.current = null;
    }
  }, []);

  return (
    <div className="relative h-full w-full">
      <div
        ref={viewportRef}
        className="relative h-full w-full touch-none overflow-hidden rounded-card border border-border bg-canvas"
        style={{
          backgroundImage: 'radial-gradient(circle, var(--border) 1px, transparent 1.5px)',
          backgroundSize: '22px 22px',
          backgroundPosition: `${transform.x}px ${transform.y}px`,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          data-testid="org-chart-canvas"
          className="absolute left-0 top-0"
          style={{
            width: contentWidth,
            height: contentHeight,
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: '0 0',
          }}
        >
          {children}
        </div>
      </div>

      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
        <Button variant="secondary" size="icon" icon={Expand} aria-label={t('fitToView')} onClick={fit} />
        <Button variant="secondary" size="icon" icon={Crosshair} aria-label={t('center')} onClick={center} />
        <Button
          variant="secondary"
          size="icon"
          icon={Maximize2}
          aria-label={t('toggleFullscreen')}
          onClick={toggleFullscreen}
        />
        <Button variant="secondary" size="icon" icon={ZoomIn} aria-label={t('zoomIn')} onClick={zoomIn} />
        <Button variant="secondary" size="icon" icon={ZoomOut} aria-label={t('zoomOut')} onClick={zoomOut} />
      </div>
    </div>
  );
});
