import type { ComponentType, ReactNode } from 'react';

export const Helmet: ComponentType<{
  children?: ReactNode;
  [key: string]: unknown;
}>;
