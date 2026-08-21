/**
 * Mode-independent design tokens: spacing, radii, type scale, elevation,
 * motion and breakpoints. Colours live in `palettes.ts` because they change
 * with the active colour scheme.
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  xxl: 32,
  full: 999,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  hero: 36,
  display: 44,
} as const;

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  headingRegular: 'Outfit_400Regular',
  headingSemibold: 'Outfit_600SemiBold',
  headingBold: 'Outfit_700Bold',
} as const;

/**
 * Ready-made text styles. Headings use Outfit with tight leading, body copy
 * uses Inter with generous leading.
 */
export const type = {
  display: {
    fontFamily: fontFamily.headingBold,
    fontSize: fontSize.display,
    lineHeight: fontSize.display * 1.1,
    letterSpacing: -0.8,
  },
  hero: {
    fontFamily: fontFamily.headingBold,
    fontSize: fontSize.hero,
    lineHeight: fontSize.hero * 1.12,
    letterSpacing: -0.6,
  },
  h1: {
    fontFamily: fontFamily.headingBold,
    fontSize: fontSize.xxl,
    lineHeight: fontSize.xxl * 1.2,
    letterSpacing: -0.4,
  },
  h2: {
    fontFamily: fontFamily.headingSemibold,
    fontSize: fontSize.xl,
    lineHeight: fontSize.xl * 1.25,
    letterSpacing: -0.2,
  },
  h3: {
    fontFamily: fontFamily.headingSemibold,
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg * 1.3,
  },
  bodyLg: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg * 1.5,
  },
  body: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.md,
    lineHeight: fontSize.md * 1.5,
  },
  bodySm: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * 1.5,
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm * 1.4,
  },
  caption: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
    lineHeight: fontSize.xs * 1.4,
  },
  overline: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.xs,
    lineHeight: fontSize.xs * 1.4,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
} as const;

/** Breakpoints in dp. Mobile-first: a value applies from that width upward. */
export const breakpoints = {
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1360,
} as const;

/** Maximum readable content width per surface type. */
export const layout = {
  contentMaxWidth: 720,
  wideMaxWidth: 1120,
  readingMaxWidth: 680,
  tabBarHeight: 68,
  minTapTarget: 44,
} as const;

export const duration = {
  fast: 150,
  base: 250,
  slow: 400,
  page: 600,
} as const;

export const spring = {
  press: { damping: 15, stiffness: 320 },
  gentle: { damping: 18, stiffness: 180 },
} as const;
