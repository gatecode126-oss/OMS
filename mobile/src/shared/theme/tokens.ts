/**
 * @file tokens.ts
 * @description Design tokens for the design system (Colors, Spacing, Radius, Shadows, Typography).
 */

export interface ThemeColors {
  primary: string;
  secondary: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
  background: string;
  surface: string;
  card: string;
  border: string;
  text: string;
  textMuted: string;
  textLight: string;
  neutral: string;
  neutralLight: string;
  shadow: string;
}

export const lightColors: ThemeColors = {
  primary: '#3D5BD9',
  secondary: '#5670E0',
  success: '#7BCBA4',
  warning: '#F2D675',
  danger: '#BB4444',
  info: '#3D5BD9',
  background: '#EEF0F6',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  border: '#ECEDF0',
  text: '#17181D',
  textMuted: '#55565E',
  textLight: '#8A8B93',
  neutral: '#55565E',
  neutralLight: '#ECEDF0',
  shadow: 'rgba(23,24,29,0.07)',
};

export const darkColors: ThemeColors = {
  primary: '#6F86FF',
  secondary: '#8FA2FF',
  success: '#7BCBA4',
  warning: '#F2D675',
  danger: '#EC8A8A',
  info: '#6F86FF',
  background: '#0E0F13',
  surface: '#1A1C23',
  card: '#1A1C23',
  border: '#2A2D36',
  text: '#F2F3F7',
  textMuted: '#B9BAC2',
  textLight: '#8A8B93',
  neutral: '#B9BAC2',
  neutralLight: '#262932',
  shadow: 'rgba(0,0,0,0.3)',
};

/** Fixed design accents. Same in light and dark; text on them is always `ink`. */
export const palette = {
  ink: '#17181D',
  white: '#FFFFFF',
  yellow: '#F2D675',
  sky: '#C6DCF4',
  green: '#7BCBA4',
  pink: '#F7DCDC',
  red: '#BB4444',
  blue: '#3D5BD9',
  onDarkMuted: '#B9BAC2',
  ringIn: '#8C9FEA',
  ringOut: '#EC8A8A',
};

export const gradients = {
  background: { light: ['#EEF0F6', '#DEE0E7'], dark: ['#0E0F13', '#08090C'] },
  blue: ['#5670E0', '#3348AE'],
  dark: ['#2A2F4A', '#14151B'],
};

export const corner = { chip: 13, tile: 22, card: 24, hero: 28, pill: 999 };

export const layout = { screenV: 20, screenH: 18, gap: 14, gridGap: 10, touch: 48 };

export const elevation = {
  card: '0px 8px 20px rgba(23,24,29,0.07)',
  blue: '0px 14px 28px rgba(61,91,217,0.22)',
  dark: '0px 14px 30px rgba(20,21,27,0.3)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
};

export const radius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  circular: 9999,
};

export const shadows = {
  light: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  medium: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  heavy: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  fab: {
    shadowColor: '#3D5BD9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
};

export const typography = {
  fonts: {
    regular: 'InstrumentSans-Regular',
    medium: 'InstrumentSans-Medium',
    semibold: 'InstrumentSans-SemiBold',
    bold: 'InstrumentSans-Bold',
  },
  sizes: {
    display: 32,
    h1: 24,
    h2: 20,
    h3: 18,
    title: 16,
    subtitle: 14,
    body: 14,
    caption: 12,
    label: 11,
  },
  lineHeights: {
    display: 40,
    h1: 32,
    h2: 26,
    h3: 24,
    title: 22,
    subtitle: 20,
    body: 20,
    caption: 16,
    label: 14,
  },
};
export type ThemeTokens = {
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  shadows: typeof shadows;
  typography: typeof typography;
};
