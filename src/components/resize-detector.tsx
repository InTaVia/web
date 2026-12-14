import type { ReactNode, Ref } from 'react';
import { useResizeDetector } from 'react-resize-detector';

interface ResizeDetectorRenderProps {
  width: number | undefined;
  height: number | undefined;
  /** Must be attached to the element which should be observed. */
  targetRef: Ref<HTMLDivElement>;
}

interface ResizeDetectorProps {
  children: (props: ResizeDetectorRenderProps) => ReactNode;
  handleHeight?: boolean;
  handleWidth?: boolean;
}

/**
 * Render-prop wrapper around `useResizeDetector`.
 *
 * Replaces the `ReactResizeDetector` component from `react-resize-detector@7`, which relied on
 * `ReactDOM.findDOMNode` (removed in React 19) when no target ref was attached.
 */
export function ResizeDetector(props: ResizeDetectorProps): ReactNode {
  const { children, handleHeight = true, handleWidth = true } = props;

  const { width, height, ref } = useResizeDetector<HTMLDivElement>({ handleHeight, handleWidth });

  return children({ width, height, targetRef: ref });
}
