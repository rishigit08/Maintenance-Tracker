import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  Animated,
  StyleSheet,
} from "react-native";
import { getCurrentMonth, getMonthRange } from "@/lib/formatters";
import { BUILDING_START_MONTH } from "@/lib/constants";

interface Props {
  visible: boolean;
  selectedMonth: string;
  onSelect: (month: string) => void;
  onClose: () => void;
}

/**
 * Bottom-sheet month picker. Lists every month from the building's start month
 * up to the current month (newest first). Shared by Home, Expenses, Income, Log.
 *
 * The dark overlay fades in while the sheet slides up — the overlay itself does
 * not translate (so it doesn't appear to "drive in" from the bottom).
 */
export default function MonthPicker({ visible, selectedMonth, onSelect, onClose }: Props) {
  const months = getMonthRange(BUILDING_START_MONTH, getCurrentMonth()).reverse();

  const translateY = useRef(new Animated.Value(600)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: visible ? 1 : 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: visible ? 0 : 600,
        useNativeDriver: true,
        damping: 24,
        stiffness: 240,
      }),
    ]).start();
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1 }}>
        {/* Dark overlay — fades in independently of the sheet */}
        <Animated.View
          style={[StyleSheet.absoluteFillObject, { backgroundColor: "rgba(0,0,0,0.4)", opacity: overlayOpacity }]}
          pointerEvents="none"
        />
        {/* Tap above the sheet to close */}
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        {/* Sheet — slides up */}
        <Pressable onPress={() => {}}>
          <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
            <View style={styles.handle} />
            <Text style={styles.title}>Select month</Text>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 340 }}>
              {months.map((month) => (
                <TouchableOpacity
                  key={month}
                  style={styles.row}
                  onPress={() => {
                    onSelect(month);
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[styles.rowText, month === selectedMonth && styles.rowTextActive]}
                  >
                    {month}
                  </Text>
                  {month === selectedMonth && <Text style={styles.check}>✓</Text>}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingBottom: 40,
    paddingTop: 12,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: "#e5e7eb",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 16,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f5",
  },
  rowText: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  rowTextActive: {
    color: "#4f46e5",
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  check: {
    fontSize: 16,
    color: "#4f46e5",
  },
});
