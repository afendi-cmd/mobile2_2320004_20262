import { ReactNode } from "react";
import { Pressable, StyleProp, ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

interface AnimatedPressableProps {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  hitSlop?: number;
}

export function AnimatedPressable({
  children,
  onPress,
  disabled = false,
  scaleTo = 0.96,
  style,
  contentStyle,
  hitSlop = 4,
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    if (disabled) return;
    scale.set(withSpring(scaleTo, { damping: 16, stiffness: 320, mass: 0.6 }));
    opacity.set(withSpring(0.88, { damping: 18, stiffness: 300 }));
  };

  const handlePressOut = () => {
    scale.set(withSpring(1, { damping: 14, stiffness: 280, mass: 0.6 }));
    opacity.set(withSpring(1, { damping: 18, stiffness: 300 }));
  };

  return (
    <Animated.View style={[style, animatedStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        hitSlop={hitSlop}
        style={contentStyle}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
