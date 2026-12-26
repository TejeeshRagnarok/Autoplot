import { Platform } from 'react-native';

// Shared typography stacks: refined architectural editorial English paired with full Telugu support.
export const fontFamilies = {
  heading: Platform.select({
    web: "'Lora', 'Noto Sans Telugu', Georgia, serif",
    default: 'System',
  }),
  body: Platform.select({
    web: "'DM Sans', 'Noto Sans Telugu', system-ui, -apple-system, sans-serif",
    default: 'System',
  }),
  mono: Platform.select({
    web: "'IBM Plex Mono', 'Noto Sans Telugu', ui-monospace, SFMono-Regular, Menlo, monospace",
    default: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  }),
  telugu: Platform.select({
    web: "'Noto Sans Telugu', 'DM Sans', system-ui, sans-serif",
    default: 'System',
  }),
};

const sharedSpacing = {
  grid: 8,
  gap: 16,
  padding: 24,
  cardGap: 24,
  sectionGap: 32,
  margin: 32,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

const sharedRadius = {
  input: 8,
  button: 8,
  card: 12,
  header: 0,
  badge: 100,
};

const buildTypography = (textColor, secondaryColor) => ({
  h1: {
    fontSize: 28,
    fontWeight: '700',
    color: textColor,
    fontFamily: fontFamilies.heading,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 21,
    fontWeight: '600',
    color: textColor,
    fontFamily: fontFamilies.heading,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 16,
    fontWeight: '600',
    color: textColor,
    fontFamily: fontFamilies.heading,
  },
  body: {
    fontSize: 14,
    fontWeight: '500',
    color: textColor,
    fontFamily: fontFamilies.body,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400',
    color: secondaryColor,
    fontFamily: fontFamilies.body,
  },
  metric: {
    fontSize: 14,
    fontWeight: '600',
    color: textColor,
    fontFamily: fontFamilies.mono,
  },
});

// Dark Theme (Default): True Rich Maroon & Warm Beige — flat, classic, unmistakable
export const darkTheme = {
  name: 'dark',
  colors: {
    background: '#3E0F1A', // True rich matte maroon canvas
    surface: '#4F1522', // Elevated classic maroon card
    surfaceAlt: '#631C2C', // Distinct recessed burgundy/maroon panel
    primary: '#802033', // Royal architectural maroon
    primaryDark: '#2A0911', // Deep velvet maroon anchor
    primaryLight: '#5C1827',
    accent: '#EBDCC3', // Warm architectural beige / cream-sand
    accentLight: 'rgba(235, 220, 195, 0.16)',
    text: '#F8F2E8', // Warm beige-ivory text
    textSecondary: '#D5C2B4', // Soft beige-taupe secondary text
    border: '#732535', // Crisp maroon rule
    divider: '#5C1B28',
    blueprintLine: 'rgba(235, 220, 195, 0.12)',
    gridLine: 'rgba(235, 220, 195, 0.06)',
    onPrimary: '#F8F2E8',
    onAccent: '#3E0F1A',
    success: '#6BB082',
    successBg: 'rgba(107, 176, 130, 0.18)',
    warning: '#E0B06A',
    warningBg: 'rgba(224, 176, 106, 0.18)',
    danger: '#F2A0A0',
    dangerBg: 'rgba(242, 160, 160, 0.18)',
  },
  fonts: fontFamilies,
  spacing: sharedSpacing,
  radius: sharedRadius,
  typography: buildTypography('#F8F2E8', '#D5C2B4'),
  elevation: {
    soft: {
      shadowColor: '#1E050B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.30,
      shadowRadius: 10,
      elevation: 2,
    },
    raised: {
      shadowColor: '#1E050B',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.38,
      shadowRadius: 22,
      elevation: 5,
    },
  },
};

// Light Theme: Warm Beige Paper & Bold True Maroon — heritage, crisp, flat
export const lightTheme = {
  name: 'light',
  colors: {
    background: '#F2E9DA', // Warm rich beige paper
    surface: '#FBF7F0', // Clean ivory-beige sheet
    surfaceAlt: '#E6D9C3', // Distinct sand-beige recessed panel
    primary: '#7A182B', // Unmistakable classic maroon
    primaryDark: '#58101E',
    primaryLight: '#F1DFE2',
    accent: '#8B1E32', // Rich matte maroon accent
    accentLight: '#F2E1E4',
    text: '#2E1016', // Deep maroon-espresso ink
    textSecondary: '#6E5458',
    border: '#D5C3AA',
    divider: '#E4D6C2',
    blueprintLine: 'rgba(122, 24, 43, 0.09)',
    gridLine: 'rgba(122, 24, 43, 0.055)',
    onPrimary: '#FBF7F0',
    onAccent: '#FBF7F0',
    success: '#2E6F4E',
    successBg: '#EAF4EE',
    warning: '#9A6B2F',
    warningBg: '#F9F2E8',
    danger: '#9E2A2B',
    dangerBg: '#F9EBEB',
  },
  fonts: fontFamilies,
  spacing: sharedSpacing,
  radius: sharedRadius,
  typography: buildTypography('#2E1016', '#6E5458'),
  elevation: {
    soft: {
      shadowColor: '#58101E',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    raised: {
      shadowColor: '#58101E',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.10,
      shadowRadius: 20,
      elevation: 4,
    },
  },
};

export const crimsonTheme = {
  ...darkTheme,
  name: 'crimson',
};

// Default export matches primary brand theme (Beige Primary + Maroon Secondary)
export const theme = lightTheme;
