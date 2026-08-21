import { useMemo } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { breakpoints, layout } from '@/theme/tokens';

export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface Responsive {
  width: number;
  height: number;
  breakpoint: Breakpoint;
  /** Phone-sized viewport. */
  isCompact: boolean;
  /** Tablet / small laptop and up — two-column layouts become viable. */
  isMedium: boolean;
  /** Desktop and up — three columns, persistent side rail. */
  isWide: boolean;
  /** True on web regardless of viewport size (hover, keyboard focus). */
  isWeb: boolean;
  /** Column count for card grids at the current width. */
  columns: number;
  /** Horizontal gutter that grows with the viewport. */
  gutter: number;
  /** Max width for centred content. */
  contentWidth: number;
  wideWidth: number;
}

/**
 * Single source of truth for layout decisions. Screens read `columns` and
 * `gutter` instead of branching on raw widths.
 */
export function useResponsive(): Responsive {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const breakpoint: Breakpoint =
      width >= breakpoints.xl
        ? 'xl'
        : width >= breakpoints.lg
          ? 'lg'
          : width >= breakpoints.md
            ? 'md'
            : width >= breakpoints.sm
              ? 'sm'
              : 'xs';

    const isMedium = width >= breakpoints.md;
    const isWide = width >= breakpoints.lg;

    return {
      width,
      height,
      breakpoint,
      isCompact: !isMedium,
      isMedium,
      isWide,
      isWeb: Platform.OS === 'web',
      columns: isWide ? 3 : isMedium ? 2 : 1,
      gutter: isWide ? 32 : isMedium ? 24 : 16,
      contentWidth: layout.contentMaxWidth,
      wideWidth: layout.wideMaxWidth,
    };
  }, [width, height]);
}
