import type { Entity } from '@intavia/api-client';
import type { JSX } from 'react';

interface EntityDescriptionProps {
  description: Entity['description'];
}

export function EntityDescription(props: EntityDescriptionProps): JSX.Element {
  const { description } = props;

  return <>{description}</>;
}
