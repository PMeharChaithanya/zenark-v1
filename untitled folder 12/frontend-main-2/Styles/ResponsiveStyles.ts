import { Dimensions } from 'react-native';

/**
 * Mobile-first responsive style utilities
 * Base breakpoints: Mobile (< 768px), Tablet (768-1024px), Desktop (1024px+)
 */

const { width } = Dimensions.get('window');

export const isMobileScreen = width < 768;
export const isTabletScreen = width >= 768 && width < 1024;
export const isDesktopScreen = width >= 1024;

// Scaling based on 375px baseline (standard mobile width)
const baseWidth = 375;
export const scale = (value: number) => (width / baseWidth) * value;
export const scaleFont = (value: number) => (width / baseWidth) * value * 0.9;

/**
 * Get responsive padding based on screen size
 */
export const getResponsivePadding = () => {
  if (isMobileScreen) return 12;
  if (isTabletScreen) return 20;
  return 32;
};

/**
 * Get responsive margin based on screen size
 */
export const getResponsiveMargin = () => {
  if (isMobileScreen) return 12;
  if (isTabletScreen) return 16;
  return 24;
};

/**
 * Get responsive font sizes
 */
export const fontSizes = {
  h1: scaleFont(isMobileScreen ? 24 : isTabletScreen ? 28 : 32),
  h2: scaleFont(isMobileScreen ? 20 : isTabletScreen ? 24 : 28),
  h3: scaleFont(isMobileScreen ? 18 : isTabletScreen ? 20 : 24),
  body: scaleFont(isMobileScreen ? 14 : isTabletScreen ? 16 : 16),
  small: scaleFont(isMobileScreen ? 12 : isTabletScreen ? 14 : 14),
  xs: scaleFont(isMobileScreen ? 10 : isTabletScreen ? 12 : 12),
};

/**
 * Get responsive spacing values
 */
export const spacing = {
  xs: scale(4),
  sm: scale(8),
  md: scale(12),
  lg: scale(16),
  xl: scale(24),
  xxl: scale(32),
};

/**
 * Get responsive container width
 */
export const getContainerWidth = () => {
  if (isMobileScreen) return width - 24;
  if (isTabletScreen) return Math.min(width - 40, 728);
  return Math.min(width - 64, 1200);
};

/**
 * Get responsive column count for grids
 */
export const getGridColumns = () => {
  if (isMobileScreen) return 1;
  if (isTabletScreen) return 2;
  return 3;
};
