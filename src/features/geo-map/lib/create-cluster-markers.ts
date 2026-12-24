import type { Feature, Point } from 'geojson';

import type {
  ClusterMarker,
  ClusterProperties,
  DotMarker,
  SerializedPointProperties,
} from '@/features/geo-map/geo-map-cluster-marker-layer';

interface CreateClusterMarkersParams {
  features: Array<Feature>;
}

interface CreateClusterMarkersResult {
  _clusterMarkers: Array<ClusterMarker>;
  _dotMarkers: Array<DotMarker>;
}

export function createClusterMarkers(
  params: CreateClusterMarkersParams,
): CreateClusterMarkersResult {
  const { features } = params;

  const _clusterMarkers: Record<string, ClusterMarker> = {};
  const _dotMarkers: Record<string, DotMarker> = {};

  features.forEach((feature) => {
    const properties = feature.properties;

    if (properties == null) return;

    const coordinates = (feature.geometry as Point).coordinates;

    if (properties['cluster'] == null) {
      const dotMarkerId = JSON.parse(properties.event).id;
      _dotMarkers[dotMarkerId] = {
        id: dotMarkerId,
        coordinates,
        feature: feature as Feature<Point, SerializedPointProperties>,
      };
      return;
    }

    const clusterMarkerId = properties['cluster_id'];

    const [longitude, latitude] = coordinates as [number, number];

    const clusterMarker = {
      id: clusterMarkerId,
      coordinates: { longitude, latitude },
      properties: properties as ClusterProperties,
    };
    _clusterMarkers[clusterMarkerId] = clusterMarker;
  });

  return {
    _clusterMarkers: Object.values(_clusterMarkers),
    _dotMarkers: Object.values(_dotMarkers),
  };
}
