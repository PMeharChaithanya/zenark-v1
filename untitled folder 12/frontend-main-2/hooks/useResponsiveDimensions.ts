import { useState, useEffect } from 'react';
import { Dimensions, ScaledSize } from 'react-native';

interface ResponsiveStyles {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  scale: (value: number) => number;
  scaleFont: (value: number) => number;
  isLandscape: boolean;
  isPortrait: boolean;
}

/**
 * A custom hook that provides screen dimensions and updates them on change.
 * @returns {ScaledSize} An object containing screen width, height, scale, and fontScale.
 */
export const useResponsiveDimensions = (): ScaledSize => {
  const [screenData, setScreenData] = useState<ScaledSize>(Dimensions.get('window'));

  useEffect(() => {
    const onChange = (result: { window: ScaledSize }) => {
      setScreenData(result.window);
    };

    const subscription = Dimensions.addEventListener('change', onChange);

    return () => subscription?.remove();
  }, []);

  return screenData;
};

/**
 * Enhanced hook for responsive design with mobile-first approach
 * Provides breakpoints and scaling utilities for all screen sizes
 */
export const useResponsiveLayout = (): ResponsiveStyles => {
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));

  useEffect(() => {
    const onChange = (result: { window: ScaledSize }) => {
      setDimensions(result.window);
    };

    const subscription = Dimensions.addEventListener('change', onChange);
    return () => subscription?.remove();
  }, []);

  const width = dimensions.width;
  const height = dimensions.height;
  const isPortrait = height >= width;
  const isLandscape = width > height;

  // Breakpoints
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1024;
  const isDesktop = width >= 1024;

  // Scaling functions based on base mobile size (375px width)
  const baseWidth = 375;
  const scale = (value: number) => (width / baseWidth) * value;
  const scaleFont = (value: number) => (width / baseWidth) * value * 0.9; // Slightly less aggressive for fonts

  return {
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    scale,
    scaleFont,
    isLandscape,
    isPortrait,
  };
};
