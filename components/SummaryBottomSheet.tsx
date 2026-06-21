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
import { ChatIcon, MoneyBagIcon } from "@/components/icons/AppIcons";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function SummaryBottomSheet({ visible, onClose }: Props) {
  const translateY = useRef(new Animated.Value(500)).current;

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: visible ? 0 : 500,
      useNativeDriver: true,
      damping: 22,
      stiffness: 220,
    }).start();
  }, [visible]);

  const navigate = (route: string) => {
    onClose();
    setTimeout(() => router.push(route as never), 250);
  };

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
            {/* Handle bar */}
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

            {/* Sheet title row */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  color: "#111118",
                  fontSize: 18,
                  fontFamily: "PlusJakartaSans_600SemiBold",
                }}
              >
                Summary
              </Text>
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  setTimeout(() => router.push("/edit-templates" as never), 250);
                }}
                activeOpacity={0.7}
              >
                <Text
                  style={{
                    color: "#525261",
                    fontSize: 13,
                    fontFamily: "PlusJakartaSans_500Medium",
                  }}
                >
                  Templates
                </Text>
              </TouchableOpacity>
            </View>

            {/* Supervisor Summary */}
            <TouchableOpacity
              onPress={() => navigate("/supervisor-summary")}
              activeOpacity={0.7}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 14,
                borderBottomWidth: 1,
                borderBottomColor: "#F3F4F6",
              }}
            >
              <View style={{ width: 28, alignItems: "center", marginRight: 14 }}>
                <ChatIcon size={22} color="#525261" />
              </View>
              <Text
                style={{
                  flex: 1,
                  color: "#525261",
                  fontSize: 15,
                  fontFamily: "PlusJakartaSans_600SemiBold",
                }}
              >
                Supervisor Summary
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </TouchableOpacity>

            {/* Monthly Balance Sheet */}
            <TouchableOpacity
              onPress={() => navigate("/balance-sheet")}
              activeOpacity={0.7}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 14,
              }}
            >
              <View style={{ width: 28, alignItems: "center", marginRight: 14 }}>
                <MoneyBagIcon size={22} color="#525261" />
              </View>
              <Text
                style={{
                  flex: 1,
                  color: "#525261",
                  fontSize: 15,
                  fontFamily: "PlusJakartaSans_600SemiBold",
                }}
              >
                Monthly Balance Sheet
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </TouchableOpacity>

          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
