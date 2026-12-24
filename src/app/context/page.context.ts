import { createContext } from 'react';

interface PageContextValue {
  page?: 'story-creator' | 'visual-analytics-studio';
  storyId?: string;
}

export const PageContext = createContext<PageContextValue>({});
