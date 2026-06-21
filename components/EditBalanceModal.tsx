import { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import { saveManualBalance } from "@/lib/balance";

interface Props {
  visible: boolean;
  month: string;
  currentCash: number;
  currentOnline: number;
  onClose: () => void;
  onSaved: () => void;
}

export default function EditBalanceModal({
  visible,
  month,
  currentCash,
  currentOnline,
  onClose,
  onSaved,
}: Props) {
  const [cash, setCash] = useState(String(currentCash));
  const [online, setOnline] = useState(String(currentOnline));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (visible) {
      setCash(String(currentCash));
      setOnline(String(currentOnline));
      setError("");
    }
  }, [visible, currentCash, currentOnline]);

  const handleSave = async () => {
    const cashVal = parseInt(cash.replace(/,/g, ""), 10);
    const onlineVal = parseInt(online.replace(/,/g, ""), 10);
    if (isNaN(cashVal) || isNaN(onlineVal) || cashVal < 0 || onlineVal < 0) {
      setError("Please enter valid amounts.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await saveManualBalance(month, cashVal, onlineVal);
      onSaved();
      onClose();
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", alignItems: "center" }}
        onPress={onClose}
      >
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable onPress={() => {}}>
            <View
              style={{
                backgroundColor: "#fff",
                borderRadius: 20,
                padding: 24,
                width: 320,
                gap: 20,
              }}
            >
              <View style={{ gap: 4 }}>
                <Text style={{ fontSize: 16, fontFamily: "PlusJakartaSans_600SemiBold", color: "#111118" }}>
                  Correct Balance
                </Text>
                <Text style={{ fontSize: 13, fontFamily: "PlusJakartaSans_400Regular", color: "#525261" }}>
                  {month} · Values will cascade to all later months
                </Text>
              </View>

              <View style={{ gap: 12 }}>
                <View style={{ gap: 6 }}>
                  <Text style={{ fontSize: 12, fontFamily: "PlusJakartaSans_600SemiBold", color: "#525261" }}>
                    Cash (treasurer)
                  </Text>
                  <TextInput
                    value={cash}
                    onChangeText={setCash}
                    keyboardType="numeric"
                    style={{
                      borderWidth: 1,
                      borderColor: "#e5e7eb",
                      borderRadius: 10,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      fontSize: 15,
                      fontFamily: "PlusJakartaSans_500Medium",
                      color: "#111118",
                    }}
                    placeholder="0"
                    placeholderTextColor="#aaa"
                  />
                </View>
                <View style={{ gap: 6 }}>
                  <Text style={{ fontSize: 12, fontFamily: "PlusJakartaSans_600SemiBold", color: "#525261" }}>
                    Online (supervisor)
                  </Text>
                  <TextInput
                    value={online}
                    onChangeText={setOnline}
                    keyboardType="numeric"
                    style={{
                      borderWidth: 1,
                      borderColor: "#e5e7eb",
                      borderRadius: 10,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      fontSize: 15,
                      fontFamily: "PlusJakartaSans_500Medium",
                      color: "#111118",
                    }}
                    placeholder="0"
                    placeholderTextColor="#aaa"
                  />
                </View>
              </View>

              {error ? (
                <Text style={{ fontSize: 12, color: "#DC2626", fontFamily: "PlusJakartaSans_500Medium" }}>
                  {error}
                </Text>
              ) : null}

              <View style={{ flexDirection: "row", gap: 10 }}>
                <TouchableOpacity
                  onPress={onClose}
                  activeOpacity={0.7}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: "#e5e7eb",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontSize: 14, fontFamily: "PlusJakartaSans_600SemiBold", color: "#525261" }}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSave}
                  activeOpacity={0.7}
                  disabled={saving}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: "#4F46E5",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={{ fontSize: 14, fontFamily: "PlusJakartaSans_600SemiBold", color: "#fff" }}>
                      Save
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}
