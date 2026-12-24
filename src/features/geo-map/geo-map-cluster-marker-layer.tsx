import type { Entity, Event, Place } from '@intavia/api-client';
import type { Feature, FeatureCollection, Point, Position } from 'geojson';
import type { JSX } from 'react';
import { useEffect, useMemo } from 'react';
import { type LayerProps, Layer, Source, useMap } from 'react-map-gl/maplibre';

import type { KindColor } from '@/features/common/visualization.config';
import { DonutChartLayer } from '@/features/geo-map/donut-chart-layer';
import { DotClusterLayer } from '@/features/geo-map/dot-cluster-layer';
import { createKey } from '@/lib/create-key';

/** Nested properties are stringified by `maplibre-gl` when querying source features. */
export interface SerializedPointProperties {
  event: string;
  place: string;
}

export interface DotMarker {
  id: string;
  coordinates: Position;
  feature: Feature<Point, SerializedPointProperties>;
}

/** Includes one count per value of the property used for clustering. */
export type ClusterProperties = Record<string, number>;

export interface ClusterMarker {
  id: number;
  coordinates: { longitude: number; latitude: number };
  properties: ClusterProperties;
}

export interface GeoMapClusterLayerProps {
  id: string;
  clusterProperties?: Record<string, unknown>;
  clusterByProperty?: string;
  clusterType?: 'donut' | 'dot';
  colors: Record<string, KindColor>;
  data: FeatureCollection<Point, { event: Event; place: Place }>;
  /** @default false */
  isCluster?: boolean;
  onToggleSelection?: (ids: Array<string>) => void;
  highlightedByVis: never | { entities: Array<Entity['id']>; events: Array<Event['id']> };
}

/**
 * GeoJSON marker layer for geo-visualisation.
 */
export function GeoMapClusterMarkerLayer(props: GeoMapClusterLayerProps): JSX.Element {
  const {
    id,
    clusterProperties,
    clusterByProperty,
    clusterType = 'donut',
    colors,
    data,
    isCluster = false,
    onToggleSelection,
    highlightedByVis,
  } = props;

  const layer = useMemo(() => {
    const layer: LayerProps = {
      id: 'circle-layer',
      type: 'circle',
      paint: {
        'circle-radius': 0,
        'circle-stroke-color': 'salmon',
        'circle-stroke-width': ['case', ['boolean', ['feature-state', 'hover'], false], 2, 0],
      },
      /** Only paint circles which are not included in the cluster. */
      filter: ['!=', 'cluster', true],
    };

    return layer;
  }, []);

  const { current: map } = useMap();

  useEffect(() => {
    if (map == null) return;
    map.triggerRepaint();
  }, [map, clusterType, data]);

  return (
    <Source
      key={createKey(id, String(isCluster))}
      id={id}
      cluster={isCluster}
      clusterRadius={clusterType === 'donut' ? 50 : 80}
      clusterProperties={clusterProperties}
      data={data}
      type="geojson"
    >
      {/* Workaround for clusters to work  */}
      <Layer {...layer} />

      {isCluster && clusterType === 'donut' ? (
        <DonutChartLayer
          colors={colors}
          id={id}
          clusterByProperty={clusterByProperty!}
          onToggleSelection={onToggleSelection}
          highlightedByVis={highlightedByVis}
        />
      ) : null}
      {isCluster && clusterType === 'dot' ? (
        <DotClusterLayer
          colors={colors}
          id={id}
          clusterByProperty={clusterByProperty!}
          onToggleSelection={onToggleSelection}
          highlightedByVis={highlightedByVis}
        />
      ) : null}
    </Source>
  );
}
