import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

export default function QuickActions() {
  return (
    <View className="flex-row gap-3 mx-4 mb-5">
      <TouchableOpacity
        className="flex-1 flex-row items-center justify-center bg-green-600 rounded-xl py-3.5 gap-2"
        onPress={() => router.push("/log-income" as never)}
        activeOpacity={0.85}
      >
        <Ionicons name="add-circle-outline" size={20} color="white" />
        <Text className="text-white font-semibold text-sm">Log income</Text>
      </TouchableOpacity>
      <TouchableOpacity
        className="flex-1 flex-row items-center justify-center bg-red-500 rounded-xl py-3.5 gap-2"
        onPress={() => router.push("/log-expense" as never)}
        activeOpacity={0.85}
      >
        <Ionicons name="remove-circle-outline" size={20} color="white" />
        <Text className="text-white font-semibold text-sm">Log expense</Text>
      </TouchableOpacity>
    </View>
  );
}
