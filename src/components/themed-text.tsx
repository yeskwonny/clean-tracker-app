import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, Nunito, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  small: { fontFamily: Nunito.semibold, fontSize: 15, lineHeight: 21 },
  smallBold: { fontFamily: Nunito.extrabold, fontSize: 15, lineHeight: 21 },
  default: { fontFamily: Nunito.bold, fontSize: 17, lineHeight: 24 },
  title: { fontFamily: Nunito.extrabold, fontSize: 48, lineHeight: 54 },
  subtitle: { fontFamily: Nunito.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.4 },
  link: { fontFamily: Nunito.semibold, fontSize: 15, lineHeight: 30 },
  linkPrimary: { fontFamily: Nunito.bold, fontSize: 15, lineHeight: 30 },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
