import { AccessibilityInfo, Animated, Easing, Pressable } from 'react-native';
import { useEffect, useRef, useState, type ComponentProps } from 'react';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function MotionPressable({ children, onPressIn, onPressOut, style, ...props }: ComponentProps<typeof Pressable>) {
  const scale = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const animate = (toValue: number) => {
    Animated.timing(scale, {
      toValue: reduceMotion ? 1 : toValue,
      duration: reduceMotion ? 0 : 120,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  return <AnimatedPressable {...props} style={[style as never, { transform: [{ scale }] }]} onPressIn={(event) => { animate(0.97); onPressIn?.(event); }} onPressOut={(event) => { animate(1); onPressOut?.(event); }}>{children}</AnimatedPressable>;
}