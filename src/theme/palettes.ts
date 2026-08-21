/**
 * Semantic colour palettes. Screens never hardcode a hex — they read a role
 * (`t.colors.surface`, `t.colors.textMuted`) so the same component renders
 * correctly in both schemes.
 */
import type { SubjectKey } from '@/data/subjects';

export type ColorScheme = 'light' | 'dark';

export interface Palette {
  /** App background, furthest back. */
  bg: string;
  /** Slightly raised background band (headers, hero areas). */
  bgElevated: string;
  /** Recessed area (input wells, track backgrounds). */
  bgSunken: string;
  /** Default card / sheet fill. */
  surface: string;
  /** Card fill on hover / press. */
  surfaceHover: string;
  /** Higher-contrast card used to draw attention. */
  surfaceStrong: string;
  /** Translucent fill for glass surfaces over imagery. */
  surfaceGlass: string;

  border: string;
  borderStrong: string;

  text: string;
  textSecondary: string;
  textMuted: string;
  /** Text that sits on top of `primary` / coloured fills. */
  textOnAccent: string;

  primary: string;
  primaryHover: string;
  primarySoft: string;

  accent: string;
  accentSoft: string;

  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;

  /** Scrim behind modals and sheets. */
  overlay: string;
  /** Decorative wave / illustration fill. */
  decor: string;
}

const darkPalette: Palette = {
  bg: '#080F1D',
  bgElevated: '#0D1A2E',
  bgSunken: '#050A14',
  surface: '#122440',
  surfaceHover: '#18304F',
  surfaceStrong: '#1B3557',
  surfaceGlass: 'rgba(18, 36, 64, 0.72)',

  border: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.20)',

  text: '#F2F6FB',
  textSecondary: '#AABCD3',
  textMuted: '#7389A3',
  textOnAccent: '#FFFFFF',

  primary: '#2E8FF0',
  primaryHover: '#4FA5F7',
  primarySoft: 'rgba(46, 143, 240, 0.18)',

  accent: '#F4A935',
  accentSoft: 'rgba(244, 169, 53, 0.18)',

  success: '#25BE8E',
  successSoft: 'rgba(37, 190, 142, 0.18)',
  warning: '#F0A93B',
  warningSoft: 'rgba(240, 169, 59, 0.18)',
  danger: '#F2695D',
  dangerSoft: 'rgba(242, 105, 93, 0.18)',
  info: '#5AC8E8',
  infoSoft: 'rgba(90, 200, 232, 0.18)',

  overlay: 'rgba(3, 8, 16, 0.74)',
  decor: 'rgba(46, 143, 240, 0.14)',
};

const lightPalette: Palette = {
  bg: '#F3F7FC',
  bgElevated: '#FFFFFF',
  bgSunken: '#E6EDF6',
  surface: '#FFFFFF',
  surfaceHover: '#EFF4FA',
  surfaceStrong: '#E8F0FA',
  surfaceGlass: 'rgba(255, 255, 255, 0.78)',

  border: 'rgba(12, 32, 60, 0.10)',
  borderStrong: 'rgba(12, 32, 60, 0.22)',

  text: '#0A1628',
  textSecondary: '#42566F',
  textMuted: '#6B7F98',
  textOnAccent: '#FFFFFF',

  primary: '#1565C0',
  primaryHover: '#0F5AAE',
  primarySoft: 'rgba(21, 101, 192, 0.10)',

  accent: '#B87309',
  accentSoft: 'rgba(184, 115, 9, 0.12)',

  success: '#0E8A66',
  successSoft: 'rgba(14, 138, 102, 0.12)',
  warning: '#A9700B',
  warningSoft: 'rgba(169, 112, 11, 0.12)',
  danger: '#C3382C',
  dangerSoft: 'rgba(195, 56, 44, 0.12)',
  info: '#0E7490',
  infoSoft: 'rgba(14, 116, 144, 0.12)',

  overlay: 'rgba(10, 22, 40, 0.45)',
  decor: 'rgba(21, 101, 192, 0.10)',
};

/**
 * Subject accents, one categorical slot per subject.
 *
 * The raw brand colours in `subjects.ts` are not usable as a data palette —
 * several are invisible against one surface or the other (`tides` on navy),
 * and the brown/gold pair was indistinguishable even with normal colour
 * vision. These hues and their **order** were validated instead: every
 * adjacent pair clears the CVD and normal-vision separation floors on both
 * app surfaces. Reordering the subjects means re-validating.
 *
 * Three light-mode slots sit just under 3:1 against white, which is allowed
 * only because subject colour is never the sole carrier of meaning — every
 * bar, badge and legend entry is directly labelled with the subject name.
 */
export const subjectColors: Record<ColorScheme, Record<SubjectKey, string>> = {
  light: {
    navigation: '#2A78D6',
    rieam: '#EB6834',
    meteorology: '#1BAF7A',
    safety: '#EDA100',
    tides: '#E87BA4',
    communications: '#008300',
    legislation: '#4A3AA7',
  },
  dark: {
    navigation: '#3987E5',
    rieam: '#D95926',
    meteorology: '#199E70',
    safety: '#C98500',
    tides: '#D55181',
    communications: '#008300',
    legislation: '#9085E9',
  },
};

/**
 * Single-hue sequential ramp (light → dark) for magnitude encoding, e.g. the
 * activity streak. Never use the categorical palette for continuous data.
 */
export const sequentialRamp: Record<ColorScheme, string[]> = {
  light: ['#CDE2FB', '#9EC5F4', '#6DA7EC', '#3987E5', '#256ABF', '#184F95'],
  dark: ['#184F95', '#1C5CAB', '#256ABF', '#2A78D6', '#3987E5', '#5598E7'],
};

/** Two-stop gradients for hero cards, keyed by intent. */
export const gradients: Record<ColorScheme, Record<string, readonly [string, string]>> = {
  dark: {
    primary: ['#2E8FF0', '#1A3FA8'],
    study: ['#25BE8E', '#0A5A48'],
    custom: ['#F4A935', '#C2571A'],
    bank: ['#1B3557', '#0D1A2E'],
    hero: ['#0D1A2E', '#080F1D'],
    success: ['#25BE8E', '#128063'],
    danger: ['#F2695D', '#A62F26'],
  },
  light: {
    primary: ['#2C82DE', '#134C9E'],
    study: ['#17A87E', '#0B6B52'],
    custom: ['#E0952B', '#B2571A'],
    bank: ['#4E6E96', '#2E4A6D'],
    hero: ['#FFFFFF', '#E9F1FA'],
    success: ['#17A87E', '#0C7256'],
    danger: ['#D9584B', '#9E2C23'],
  },
};

export const palettes: Record<ColorScheme, Palette> = {
  dark: darkPalette,
  light: lightPalette,
};
