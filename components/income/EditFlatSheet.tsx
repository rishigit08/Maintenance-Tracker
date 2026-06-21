import { useEffect, useRef, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Pressable,
} from "react-native";
import { supabase } from "@/lib/supabase";
import { Flat } from "@/types";

interface Props {
  flat: Flat | null;
  onClose: () => void;
  onSaved: (updated: Flat) => void;
}

export default function EditFlatSheet({ flat, onClose, onSaved }: Props) {
  const [ownerName, setOwnerName] = useState("");
  const [monthlyAmount, setMonthlyAmount] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const visible = !!flat;

  const translateY = useRef(new Animated.Value(600)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  // Animate open / close
  useEffect(() => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: visible ? 1 : 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: visible ? 0 : 600,
        damping: 22,
        stiffness: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible]);

  // Sync fields when a flat is loaded
  useEffect(() => {
    if (flat) {
      setOwnerName(flat.owner_name);
      setMonthlyAmount(String(flat.monthly_amount));
      setIsActive(flat.is_active);
    }
  }, [flat]);

  const handleSave = async () => {
    if (!flat) return;
    const name = ownerName.trim();
    if (!name) return;
    const amount = parseInt(monthlyAmount, 10);
    if (!amount || amount <= 0) return;

    setSaving(true);
    const { data, error } = await supabase
      .from("flats")
      .update({ owner_name: name, monthly_amount: amount, is_active: isActive })
      .eq("id", flat.id)
      .select()
      .single();
    setSaving(false);
    if (error) return;

    onSaved(data as Flat);
    onClose();
  };

  const canSave = ownerName.trim().length > 0 && parseInt(monthlyAmount, 10) > 0;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Dark overlay — fades in independently */}
        <Animated.View
          style={[StyleSheet.absoluteFillObject, styles.backdrop, { opacity: overlayOpacity }]}
          pointerEvents="none"
        />

        {/* Tap above sheet to close */}
        <Pressable style={{ flex: 1 }} onPress={onClose} />

        {/* Sheet — slides up from bottom */}
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View style={styles.handle} />

          <Text style={styles.title}>Edit flat</Text>
          <Text style={styles.subtitle}>{flat?.flat_number}</Text>

          <Text style={styles.label}>Owner name</Text>
          <TextInput
            style={styles.input}
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="e.g. Ravi Kumar"
            placeholderTextColor="#c5c5d0"
            autoCapitalize="words"
            returnKeyType="next"
          />

          <Text style={styles.label}>Monthly maintenance (₹)</Text>
          <TextInput
            style={styles.input}
            value={monthlyAmount}
            onChangeText={setMonthlyAmount}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor="#c5c5d0"
            returnKeyType="done"
          />

          <Text style={styles.label}>Status</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleBtn, isActive && styles.toggleBtnActive]}
              onPress={() => setIsActive(true)}
              activeOpacity={0.75}
            >
              <View style={[styles.toggleDot, isActive && styles.toggleDotActive]} />
              <Text style={[styles.toggleText, isActive && styles.toggleTextActive]}>
                Active
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toggleBtn, !isActive && styles.toggleBtnInactive]}
              onPress={() => setIsActive(false)}
              activeOpacity={0.75}
            >
              <View style={[styles.toggleDot, !isActive && styles.toggleDotInactive]} />
              <Text style={[styles.toggleText, !isActive && styles.toggleTextInactive]}>
                Inactive
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={!canSave || saving}
            activeOpacity={0.8}
          >
            <Text style={styles.saveBtnText}>{saving ? "Saving…" : "Save changes"}</Text>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingBottom: 44,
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
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
    marginBottom: 24,
  },
  label: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#525261",
    letterSpacing: 0.2,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#111118",
    marginBottom: 20,
  },
  toggleRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 28,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#f9fafb",
  },
  toggleBtnActive: {
    borderColor: "#16a34a",
    backgroundColor: "#f0fdf4",
  },
  toggleBtnInactive: {
    borderColor: "#dc2626",
    backgroundColor: "#fff1f1",
  },
  toggleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#d1d5db",
  },
  toggleDotActive: { backgroundColor: "#16a34a" },
  toggleDotInactive: { backgroundColor: "#dc2626" },
  toggleText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  toggleTextActive: {
    color: "#16a34a",
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  toggleTextInactive: {
    color: "#dc2626",
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  saveBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveBtnDisabled: {
    backgroundColor: "#d1d5db",
  },
  saveBtnText: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#ffffff",
  },
});
