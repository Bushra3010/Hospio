import React from 'react';
import {
  StyleSheet, Text as RNText, TextInput as RNTextInput, type TextStyle, type StyleProp,
} from 'react-native';
import { fonts } from '@/lib/theme';

const byWeight: Record<string, string> = {
  '100': fonts.regular, '200': fonts.regular, '300': fonts.regular, '400': fonts.regular, normal: fonts.regular,
  '500': fonts.medium, '600': fonts.semibold, '700': fonts.bold, bold: fonts.bold, '800': fonts.extrabold, '900': fonts.extrabold,
};

// Maps fontWeight to the matching Inter file, so every screen gets the client's font without per-style changes.
function withFont(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style) ?? {};
  if (flat.fontFamily) return style;
  const family = byWeight[String(flat.fontWeight ?? '400')] ?? fonts.regular;
  return [style, { fontFamily: family, fontWeight: 'normal' }];
}

export function Text({ style, ...props }: React.ComponentProps<typeof RNText>) {
  return <RNText {...props} style={withFont(style)} />;
}

export function TextInput({ style, ...props }: React.ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...props} style={withFont(style)} />;
}
