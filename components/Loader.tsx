import LottieView from "lottie-react-native";

interface Props {
  /** Width/height of the animation in px. Default 96. */
  size?: number;
}

/**
 * App-wide loading animation — two oscillating dots (purple + black).
 * Drop-in replacement for <ActivityIndicator> on any loading state.
 */
export default function Loader({ size = 40 }: Props) {
  return (
    <LottieView
      source={require("@/assets/loading.json")}
      autoPlay
      loop
      style={{ width: size, height: size }}
    />
  );
}
