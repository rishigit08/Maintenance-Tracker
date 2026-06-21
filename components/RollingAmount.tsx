import React, { useEffect, useRef } from "react";
import { Animated, Platform, StyleSheet, Text, View } from "react-native";
import type { TextStyle } from "react-native";

const nativeDriver = Platform.OS !== "web";

function RollingDigit({
  digit,
  cellHeight,
  style,
}: {
  digit: number;
  cellHeight: number;
  style: TextStyle;
}) {
  const translateY = useRef(new Animated.Value(-digit * cellHeight)).current;

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: -digit * cellHeight,
      damping: 20,
      stiffness: 200,
      useNativeDriver: nativeDriver,
    }).start();
  }, [digit]);

  return (
    <View style={{ height: cellHeight, overflow: "hidden" }}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <Text
            key={d}
            style={[style, { height: cellHeight, lineHeight: cellHeight }]}
          >
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

interface RollingAmountProps {
  value: string;
  style?: TextStyle;
}

export function RollingAmount({ value, style }: RollingAmountProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const fontSize = (flat.fontSize as number) ?? 16;
  const cellHeight = fontSize * 1.25;

  const chars = value.split("");
  const len = chars.length;

  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {chars.map((char, i) => {
        // Key from right so existing digits keep their key when length grows
        const key = len - 1 - i;
        if (char >= "0" && char <= "9") {
          return (
            <RollingDigit
              key={key}
              digit={parseInt(char, 10)}
              cellHeight={cellHeight}
              style={flat}
            />
          );
        }
        return (
          <Text key={key} style={[flat, { lineHeight: cellHeight }]}>
            {char}
          </Text>
        );
      })}
    </View>
  );
}
