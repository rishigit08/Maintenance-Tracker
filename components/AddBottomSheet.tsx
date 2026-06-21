import { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

interface Props {
  visible: boolean;
  onClose: () => void;
}

const ACTIONS = [
  {
    icon: "add-circle-outline" as const,
    label: "Log income",
    sublabel: "Record a maintenance payment",
    color: "#16A34A",
    route: "/log-income",
  },
  {
    icon: "remove-circle-outline" as const,
    label: "Log expense",
    sublabel: "Record a society expense",
    color: "#DC2626",
    route: "/log-expense",
  },
  {
    icon: "swap-horizontal-outline" as const,
    label: "Transfer cash",
    sublabel: "Move funds between accounts",
    color: "#4F46E5",
    route: "/transfer-cash",
  },
];

export default function AddBottomSheet({ visible, onClose }: Props) {
  const translateY = useRef(new Animated.Value(400)).current;

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: visible ? 0 : 400,
      useNativeDriver: true,
      damping: 22,
      stiffness: 220,
    }).start();
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}
        onPress={onClose}
      >
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => {}}>
          <Animated.View
            style={{
              transform: [{ translateY }],
              backgroundColor: "#FFFFFF",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              paddingHorizontal: 16,
              paddingBottom: 40,
            }}
          >
            <View
              style={{
                width: 40,
                height: 4,
                backgroundColor: "#E5E7EB",
                borderRadius: 2,
                alignSelf: "center",
                marginTop: 12,
                marginBottom: 20,
              }}
            />
            <Text
              style={{
                color: "#111118",
                fontSize: 18,
                fontFamily: "Inter_700Bold",
                marginBottom: 8,
              }}
            >
              Add
            </Text>
            {ACTIONS.map((action, i) => (
              <TouchableOpacity
                key={action.label}
                onPress={() => {
                  onClose();
                  setTimeout(() => router.push(action.route as never), 250);
                }}
                activeOpacity={0.7}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 16,
                  borderBottomWidth: i < ACTIONS.length - 1 ? 1 : 0,
                  borderBottomColor: "#F3F4F6",
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: action.color + "18",
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 14,
                  }}
                >
                  <Ionicons name={action.icon} size={22} color={action.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: "#111118",
                      fontSize: 15,
                      fontFamily: "Inter_600SemiBold",
                    }}
                  >
                    {action.label}
                  </Text>
                  <Text
                    style={{
                      color: "#6B7280",
                      fontSize: 13,
                      marginTop: 2,
                    }}
                  >
                    {action.sublabel}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            ))}
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
