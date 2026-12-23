import type { TextStyle, ViewStyle } from 'react-native';

export const colors = {
  primary: '#226B4D',
  primaryPressed: '#18573D',
  primaryTint: '#F1F3F0',
  macroProtein: '#8ed9da',
  macroCarbs: '#1d744e',
  macroFat: '#afd43e',
  text: '#24312B',
  mutedText: '#667085',
  surface: '#FFFFFF',
  background: '#FAFAF8',
  border: '#E4E6E2',
  borderSubtle: '#F0F1EF',
  track: '#E3E7E2',
  danger: '#B42318',
  dangerTint: '#FDECEC',
  onPrimary: '#FFFFFF',
  onPrimaryTint: '#226B4D',
  onSurface: '#24312B',
  onDanger: '#FFFFFF',
  onDangerTint: '#B42318',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 14,
  lg: 18,
  round: 999,
} as const;

// Omit fontFamily so Text and TextInput use the native system default.
export const controls = {
  minTouchTarget: 44,
  buttonMediumHeight: 48,
  buttonLargeHeight: 54,
  fieldMinHeight: 52,
  fieldPaddingVertical: 12,
} as const;
export const statusColors = {
  infoBackground: '#EFF6FF',
  infoBorder: '#BFDBFE',
  infoText: '#1E40AF',
  warningBackground: '#FFFAEB',
  warningBorder: '#FEC84B',
  warningText: '#854D0E',
  errorBorder: '#FDA29B',
} as const;

export const typography = {
  displayLg: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  displayLgMobile: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.25,
  },
  headlineLg: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    letterSpacing: -0.2,
  },
  headlineMd: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    letterSpacing: 0,
  },
  titleMd: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    letterSpacing: 0,
  },
  bodyMd: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    letterSpacing: 0,
  },
  bodySm: {
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
    letterSpacing: 0,
  },
  labelLg: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: 0,
  },
  labelSm: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.1,
  },
  monoMd: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    letterSpacing: 0,
  },
} as const satisfies Record<string, TextStyle>;

export const layout = {
  minTouchTarget: controls.minTouchTarget,
  screenPadding: spacing.md,
  cardPadding: spacing.md,
  cardGap: spacing.md,
} as const;

// The design specifies outlined cards, but no numeric shadow for floating UI.
export const borders = { hairline: 0.5, thin: 1 } as const;

export const surfaces = {
  card: {
    borderWidth: borders.thin,
    borderColor: colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
} as const satisfies Record<string, ViewStyle>;

// Durations are milliseconds; bezier arrays can be passed to Easing.bezier.
export const motion = {
  pressFeedback: { duration: 100, delay: 0, easing: 'ease-out' },
  sheetEnter: { duration: 220, delay: 0, bezier: [0.2, 0, 0, 1] },
  sheetExit: { duration: 150, delay: 0, bezier: [0.3, 0, 1, 1] },
} as const;
