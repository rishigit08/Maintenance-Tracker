import { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  interpolate,
  useDerivedValue,
} from "react-native-reanimated";
import Svg, { Circle, Path, Line } from "react-native-svg";

const COIN_SIZE = 92;
const DURATION_SPIN = 780; // ~46.8 frames @ 60fps

export default function CoinLoader() {
  const spin = useSharedValue(0);
  const underlineWidth = useSharedValue(0);
  const textOpacity = useSharedValue(1);

  useEffect(() => {
    spin.value = withRepeat(
      withTiming(1, { duration: DURATION_SPIN, easing: Easing.linear }),
      -1,
      false
    );

    underlineWidth.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 0 }),
        withDelay(
          120,
          withTiming(46, { duration: 500, easing: Easing.out(Easing.cubic) })
        ),
        withDelay(200, withTiming(0, { duration: 300, easing: Easing.in(Easing.cubic) }))
      ),
      -1,
      false
    );

    textOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) }),
        withDelay(600, withTiming(0.4, { duration: 320, easing: Easing.in(Easing.quad) })),
        withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) })
      ),
      -1,
      false
    );
  }, []);

  const coinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));

  const underlineStyle = useAnimatedStyle(() => ({
    width: underlineWidth.value,
    opacity: interpolate(underlineWidth.value, [0, 10, 46], [0, 1, 1]),
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  return (
    <View style={styles.container}>
      {/* Spinning coin */}
      <Animated.View style={[styles.coin, coinStyle]}>
        <Svg width={COIN_SIZE} height={COIN_SIZE} viewBox="0 0 92 92">
          {/* Outer ring */}
          <Circle
            cx={46}
            cy={46}
            r={43}
            stroke="#11111A"
            strokeWidth={6}
            fill="transparent"
          />
          {/* Inner ring */}
          <Circle
            cx={46}
            cy={46}
            r={29}
            stroke="#11111A"
            strokeWidth={6}
            fill="transparent"
          />
          {/* Lightning bolt */}
          <Path
            d={
              "M37.7 12.6 C37.7 13.2 37.1 14 35.6 14.7 L27.2 14.7 L27.2 15.7 " +
              "C27.2 20.9 22.6 26.8 11.5 31.4 L7.5 31.4 L26.5 48.7 " +
              "C27 49.4 27.2 50.2 27.1 51 C26.7 51.7 26 52.2 25.2 52.4 " +
              "C24.4 52.2 23.7 51.8 0.7 30.9 C0.1 29.8 0.1 28.6 0.9 27.6 " +
              "C2.1 27.2 11.5 27.2 19.7 23.8 C23 15.7 23 14.7 2.1 14.7 " +
              "C0.6 14 0 12.6 0.6 11.1 C2.1 10.5 21.8 10.5 17.5 5.9 " +
              "C11.5 4.2 2.1 4.2 0.6 3.6 C0 2.1 0.6 0.6 2.1 0 " +
              "C35.6 0 37.1 0.6 37.7 2.1 C37.1 3.6 35.6 4.2 22.2 4.2 " +
              "C26.3 10.5 35.6 10.5 37.1 11.1 Z"
            }
            fill="#11111A"
            transform="translate(27.25 21.5) scale(0.47)"
          />
        </Svg>
      </Animated.View>

      {/* Text + underline */}
      <Animated.View style={[styles.labelContainer, textStyle]}>
        <Text style={styles.label}>Loading</Text>
        <Animated.View style={[styles.underline, underlineStyle]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  coin: {
    width: COIN_SIZE,
    height: COIN_SIZE,
  },
  labelContainer: {
    alignItems: "flex-start",
    gap: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 1.5,
    color: "#11111A",
    textTransform: "uppercase",
  },
  underline: {
    height: 2,
    backgroundColor: "#11111A",
    borderRadius: 1,
  },
});
