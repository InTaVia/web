import { LayoutPriority } from 'allotment';

export const leftPaneProps = {
  minSize: 250,
  maxSize: 600,
  preferredSize: '15%',
  /* className: 'grid', */
};
export const centerPaneProps = {
  minSize: 250,
  preferredSize: '50%',
  className: 'grid',
  /** The center pane should receive leftover space, otherwise `allotment` grows the left pane first. */
  priority: LayoutPriority.High,
};
export const disclosurePaneProps = { minSize: 28 };
export const rightPaneProps = {
  minSize: 250,
  maxSize: 600,
  preferredSize: '15%',
  /* className: 'grid', */
};
