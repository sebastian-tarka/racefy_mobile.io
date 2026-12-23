import React, { useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../hooks/useTheme';
import { ms, withAlpha } from '../../theme';

// Sub-pixel rounding leaves a fraction of a point "to scroll" at either end.
const SLACK = 2;

/**
 * Fades the edges of a horizontal ScrollView or FlatList, only on the side that
 * still has something to scroll to. The fade blends into `color`, so pass the
 * background the list sits on when it is not the screen's (a card, say).
 * Not for photo strips: there it would cover the pictures.
 */
export function HorizontalFade({
  children,
  color,
  style,
}: {
  children: React.ReactElement<ScrollViewProps>;
  color?: string;
  /** Margins of the list belong here, so the fades stay on its real edges. */
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const solid = color ?? colors.background;
  const clear = withAlpha(solid, 0);
  const metrics = useRef({ x: 0, view: 0, content: 0 });
  const [edges, setEdges] = useState({ left: false, right: false });

  const update = (next: Partial<typeof metrics.current>) => {
    const m = Object.assign(metrics.current, next);
    const left = m.x > SLACK;
    const right = m.view > 0 && m.content - m.view - m.x > SLACK;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  };

  const { onScroll, onLayout, onContentSizeChange } = children.props;

  return (
    <View style={style}>
      {React.cloneElement(children, {
        scrollEventThrottle: 16,
        onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
          update({ x: e.nativeEvent.contentOffset.x });
          onScroll?.(e);
        },
        onLayout: (e: LayoutChangeEvent) => {
          update({ view: e.nativeEvent.layout.width });
          onLayout?.(e);
        },
        onContentSizeChange: (width: number, height: number) => {
          update({ content: width });
          onContentSizeChange?.(width, height);
        },
      })}
      {edges.left && (
        <LinearGradient
          testID="fade-left"
          pointerEvents="none"
          colors={[solid, clear]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.edge, styles.left]}
        />
      )}
      {edges.right && (
        <LinearGradient
          testID="fade-right"
          pointerEvents="none"
          colors={[clear, solid]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.edge, styles.right]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', top: 0, bottom: 0, width: ms(32) },
  left: { left: 0 },
  right: { right: 0 },
});
