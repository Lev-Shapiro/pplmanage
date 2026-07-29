import type { OrgChartPoint } from './org-chart-layout';

export interface ExportCardLine {
  text: string;
  weight: 'bold' | 'normal';
}

export interface ExportCard {
  x: number;
  y: number;
  width: number;
  height: number;
  accentColor?: string;
  lines: ExportCardLine[];
}

export interface ExportOrgChartOptions {
  width: number;
  height: number;
  fileName: string;
  cards: ExportCard[];
  connectorPaths: OrgChartPoint[][];
}

const EXPORT_SCALE = 2;
const CARD_RADIUS = 10;
const LINE_HEIGHT = 18;
const FIRST_LINE_OFFSET = 24;

function readCssVariable(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function exportOrgChartToPng({ width, height, fileName, cards, connectorPaths }: ExportOrgChartOptions): void {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * EXPORT_SCALE));
  canvas.height = Math.max(1, Math.round(height * EXPORT_SCALE));

  const context = canvas.getContext('2d');
  if (!context) return;

  context.scale(EXPORT_SCALE, EXPORT_SCALE);

  const canvasColor = readCssVariable('--canvas', '#f1f5f8');
  const surfaceColor = readCssVariable('--surface', '#ffffff');
  const borderColor = readCssVariable('--border', '#dce5ef');
  const inkColor = readCssVariable('--ink', '#000f30');
  const mutedColor = readCssVariable('--muted', '#476887');

  context.fillStyle = canvasColor;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = borderColor;
  context.lineWidth = 1.5;
  for (const path of connectorPaths) {
    if (path.length < 2) continue;
    context.beginPath();
    context.moveTo(path[0].x, path[0].y);
    for (const point of path.slice(1)) {
      context.lineTo(point.x, point.y);
    }
    context.stroke();
  }

  for (const card of cards) {
    drawRoundedRect(context, card.x, card.y, card.width, card.height, CARD_RADIUS);
    context.fillStyle = surfaceColor;
    context.fill();
    context.strokeStyle = borderColor;
    context.lineWidth = 1;
    context.stroke();

    if (card.accentColor) {
      context.fillStyle = card.accentColor;
      context.fillRect(card.x, card.y, card.width, 6);
    }

    let lineY = card.y + FIRST_LINE_OFFSET;
    for (const line of card.lines) {
      if (line.text) {
        context.fillStyle = line.weight === 'bold' ? inkColor : mutedColor;
        context.font = line.weight === 'bold' ? '600 13px Inter, sans-serif' : '400 12px Inter, sans-serif';
        context.textAlign = 'center';
        context.fillText(line.text, card.x + card.width / 2, lineY, card.width - 16);
      }
      lineY += LINE_HEIGHT;
    }
  }

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
