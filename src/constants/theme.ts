import '@/global.css';

import { Platform } from 'react-native';

// The "cozy storybook house" palette. See the Design section in CLAUDE.md.
const cozy = {
  text: '#46332A',
  textSecondary: '#6B5241',
  placeholder: '#8A7260',
  background: '#FCF5EA',
  // Cards, inputs and anything that sits on the page.
  backgroundElement: '#FFFCF6',
  backgroundSelected: '#F7ECDC',
  border: '#EBDCC7',
  // Green: done, selected, or the main button. Nothing else.
  accent: '#47703F',
  // Solid, so the hills don't show through a disabled button.
  accentDisabled: '#A3B39A',
  onAccent: '#FFFFFF',
  // Brick red: overdue, errors and removing.
  danger: '#9A3F24',
  progress: '#E9BE6B',
} as const;

// There is no dark design yet, so both schemes use the same palette.
export const Colors = { light: cozy, dark: cozy } as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

// Each weight is its own font file, so set fontFamily and never fontWeight:
// Android can't pick a weight from a custom family and would fake it.
export const Nunito = {
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
} as const;

export const Radius = { card: 18, choice: 22 } as const;

export const CardShadow = { boxShadow: '0 2px 8px rgba(110, 78, 48, 0.10)' } as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
