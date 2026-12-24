import type { FeatureCollection, Point } from 'geojson';
import get from 'lodash.get';
import { useMemo } from 'react';

import type { KindColor } from '@/features/common/visualization.config';

interface UseMarkerClusterParams<T> {
  /** Dotted path to feature property by which to cluster. */
  clusterByProperty: string;
  getColors: (id: string) => KindColor;
  data: FeatureCollection<Point, T>;
}

interface UseMarkerClusterResult<T> {
  colors: Record<string, KindColor>;
  data: FeatureCollection<Point, T>;
  isCluster: true;
  clusterProperties: Record<string, unknown>;
  clusterByProperty: string;
}

export function useMarkerCluster<T>(params: UseMarkerClusterParams<T>): UseMarkerClusterResult<T> {
  const { clusterByProperty, getColors, data } = params;

  const options = useMemo(() => {
    const colors = {} as Record<string, KindColor>;
    const values = new Set();
    data.features.forEach((feature) => {
      const value: string = get(feature.properties, clusterByProperty);
      values.add(value);
    });

    const clusterProperties: Record<string, unknown> = {};

    const expression = clusterByProperty.split('.').reduce<Array<unknown>>((acc, segment) => {
      return acc.length > 0 ? ['get', segment, acc] : ['get', segment];
    }, []);

    values.forEach((_value) => {
      const value = _value as string;
      const equalsExpression = ['==', expression, value];

      const clusterAccumulatorExpression = ['+', ['case', equalsExpression, 1, 0]];

      clusterProperties[value] = clusterAccumulatorExpression;

      const color = getColors(value);
      colors[value] = color;
    });

    colors['default'] = getColors('default');

    return {
      // accumulator expression
      clusterProperties,
      // cluster attribute/property used for grouping within clustering
      clusterByProperty,
      colors,
    };
  }, [clusterByProperty, data.features, getColors]);

  return { data, isCluster: true, ...options };
}
