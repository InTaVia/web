import type { Entity, Event, Place } from '@intavia/api-client';
import { assert } from '@stefanprobst/assert';
import type { Feature, LineString, Point } from 'geojson';

import { isValidPoint } from '@/features/geo-map/lib/is-valid-point';
import type {
  LineFeatureProperties,
  SpaceTime,
} from '@/features/geo-map/lib/use-line-string-feature-collection';

interface CreateLineFeatureParams {
  entity: Entity;
  events: Array<Event>;
  id: string;
  places: Array<Place>;
  spaceTime: Array<SpaceTime>;
}

export function createLineFeature(
  params: CreateLineFeatureParams,
): Feature<LineString, LineFeatureProperties> {
  const { entity, events, id, places, spaceTime } = params;

  places.forEach((place) => {
    assert(place.geometry);
    assert(isValidPoint(place.geometry));
  });

  const line: Feature<LineString, LineFeatureProperties> = {
    id: id,
    type: 'Feature',
    geometry: {
      type: 'LineString',
      coordinates: places.map((place) => {
        return (place.geometry as Point).coordinates;
      }),
    },

    properties: {
      entity,
      events,
      places,
      spaceTime,
    },
  };

  return line;
}
