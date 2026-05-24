import { Dimensions, PixelRatio, Platform } from "react-native";

const { width: RAW_WIDTH, height: RAW_HEIGHT } = Dimensions.get("window");

// Reference design dimensions (iPhone 13 / Pixel 5)
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

// Cap the working width so wide viewports (tablets, web browsers) don't
// inflate everything. We only allow scaling between 320 (small phone) and 430 (Pro Max).
const MIN_WIDTH = 320;
const MAX_WIDTH = 430;

const SCREEN_WIDTH = Math.min(Math.max(RAW_WIDTH, MIN_WIDTH), MAX_WIDTH);
const SCREEN_HEIGHT = Math.min(Math.max(RAW_HEIGHT, 568), 950);

/**
 * Width-based linear scale (clamped).
 */
export function scale(size: number): number {
  return (SCREEN_WIDTH / BASE_WIDTH) * size;
}

/**
 * Height-based linear scale (clamped).
 */
export function verticalScale(size: number): number {
  return (SCREEN_HEIGHT / BASE_HEIGHT) * size;
}

/**
 * Moderate scale — softens the scaling factor (default 0.5).
 */
export function moderateScale(size: number, factor = 0.5): number {
  return size + (scale(size) - size) * factor;
}

/**
 * Round to nearest pixel for crisp rendering.
 */
export function pixelPerfect(value: number): number {
  return PixelRatio.roundToNearestPixel(value);
}

/**
 * Font size with gentle scaling.
 */
export function fontSize(size: number): number {
  return pixelPerfect(moderateScale(size, 0.3));
}

/**
 * Spacing helper.
 */
export function space(size: number): number {
  return pixelPerfect(moderateScale(size, 0.4));
}

/**
 * Radius helper.
 */
export function r(size: number): number {
  return pixelPerfect(moderateScale(size, 0.3));
}

/**
 * Max content width for web — keeps layouts phone-shaped on desktop.
 */
export const MAX_CONTENT_WIDTH = 480;

export const device = {
  width: RAW_WIDTH,
  height: RAW_HEIGHT,
  isSmall: RAW_WIDTH < 360,
  isMedium: RAW_WIDTH >= 360 && RAW_WIDTH < 414,
  isLarge: RAW_WIDTH >= 414,
  isIOS: Platform.OS === "ios",
  isAndroid: Platform.OS === "android",
  isWeb: Platform.OS === "web",
};
