/**
 * The app's Text and TextInput: React Native's, set in Barlow with tabular
 * figures (Barlow's default digits differ in width, so timers would jump).
 * ESLint forbids importing these two from 'react-native' anywhere else.
 */
import React, { forwardRef } from 'react';
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type TextInputProps,
  type TextProps,
} from 'react-native';
import { fontFamily } from '../../theme/typography';

export const Text = forwardRef<RNText, TextProps>(function Text({ style, ...props }, ref) {
  return <RNText ref={ref} {...props} style={[styles.base, style]} />;
});
// The ref type under the component's name, as with React Native's own.
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type Text = RNText;

export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput(
  { style, ...props },
  ref,
) {
  return <RNTextInput ref={ref} {...props} style={[styles.base, style]} />;
});
// eslint-disable-next-line @typescript-eslint/no-redeclare
export type TextInput = RNTextInput;

const styles = StyleSheet.create({
  base: {
    fontFamily: fontFamily.base,
    fontVariant: ['tabular-nums'],
  },
});
