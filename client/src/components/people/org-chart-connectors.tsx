import type { OrgChartConnector } from './org-chart-layout';

export interface OrgChartConnectorsProps {
  connectors: OrgChartConnector[];
  width: number;
  height: number;
}

export function OrgChartConnectors({ connectors, width, height }: OrgChartConnectorsProps) {
  return (
    <svg className="pointer-events-none absolute left-0 top-0" width={width} height={height} aria-hidden="true">
      {connectors.map((connector) => (
        <path key={connector.id} d={connector.path} className="fill-none stroke-border" strokeWidth={1.5} />
      ))}
    </svg>
  );
}
