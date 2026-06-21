import { useState, useRef, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Pressable,
} from "react-native";
import { WalletIcon, CashIcon, ChevronDownIcon } from "@/components/icons/AppIcons";
import { supabase } from "@/lib/supabase";
import { syncBalance, syncBalanceForward } from "@/lib/balance";
import {
  getMonthRange,
  addMonths,
  dateToMonth,
  formatRupees,
} from "@/lib/formatters";
import { BUILDING_START_MONTH } from "@/lib/constants";
import { Flat, Payment } from "@/types";

interface Props {
  visible: boolean;
  currentMonth: string;
  flats: Flat[];
  allPayments: Payment[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const ADVANCE_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export default function MiscIncomeSheet({
  visible,
  currentMonth,
  flats,
  allPayments,
  onClose,
  onSaved,
}: Props) {
  // Shared
  const [mode, setMode] = useState<"upi" | "cash">("upi");
  const [saving, setSaving] = useState(false);
  const [advanceMode, setAdvanceMode] = useState(false);

  // Misc income fields
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  // Advance payment fields
  const [flatId, setFlatId] = useState<string | null>(null);
  const [advanceCount, setAdvanceCount] = useState(1);
  const [flatOpen, setFlatOpen] = useState(false);
  const [countOpen, setCountOpen] = useState(false);

  const selectedFlat = flats.find((f) => f.id === flatId) ?? null;

  const canSave = advanceMode
    ? !!selectedFlat && advanceCount > 0
    : parseInt(amount, 10) > 0 && description.trim().length > 0;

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
        damping: 22,
        stiffness: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible]);

  const reset = () => {
    setAmount("");
    setDescription("");
    setMode("upi");
    setAdvanceMode(false);
    setFlatId(null);
    setAdvanceCount(1);
    setFlatOpen(false);
    setCountOpen(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  // ── Save: misc income ──────────────────────────────────────────────────────
  const saveMiscIncome = async () => {
    const amt = parseInt(amount, 10);
    if (!amt || amt <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid amount.");
      return;
    }
    if (!description.trim()) {
      Alert.alert("Missing description", "Please add a brief description.");
      return;
    }
    setSaving(true);
    const today = new Date().toISOString().split("T")[0];
    const { error } = await supabase.from("custom_income").insert({
      amount: amt,
      description: description.trim(),
      payment_mode: mode,
      date: today,
      month: currentMonth,
    });
    setSaving(false);
    if (error) {
      Alert.alert("Error", "Could not save. Ensure the custom_income table exists in Supabase.");
      return;
    }
    await syncBalance(currentMonth);
    await onSaved();
    reset();
    onClose();
  };

  // ── Save: advance payment for a flat ───────────────────────────────────────
  const saveAdvance = async () => {
    if (!selectedFlat) {
      Alert.alert("Select a flat", "Please choose a flat.");
      return;
    }
    setSaving(true);
    const today = new Date().toISOString().split("T")[0];

    // Months already paid for this flat — so we never duplicate a record.
    const paidMonths = new Set(
      allPayments.filter((p) => p.flat_id === selectedFlat.id).map((p) => p.month)
    );

    // Anchor: first overdue month (from building start to current), else the
    // month after the current month. Then collect `advanceCount` consecutive
    // unpaid months from there.
    const overdue = getMonthRange(BUILDING_START_MONTH, currentMonth).filter(
      (m) => !paidMonths.has(m)
    );
    const startMonth = overdue[0] ?? addMonths(currentMonth, 1);

    const months: string[] = [];
    let offset = 0;
    while (months.length < advanceCount) {
      const m = addMonths(startMonth, offset);
      if (!paidMonths.has(m)) months.push(m);
      offset++;
    }

    const records = months.map((month) => ({
      flat_id: selectedFlat.id,
      amount: selectedFlat.monthly_amount,
      month,
      payment_mode: mode,
      collected_by: "supervisor" as const,
      date: today,
    }));

    const { error } = await supabase.from("payments").insert(records);
    if (error) {
      setSaving(false);
      Alert.alert("Error", "Could not save the advance payment.");
      return;
    }
    // Cash-basis: recognised in the month the money was received (today).
    await syncBalanceForward(dateToMonth(today));
    setSaving(false);
    await onSaved();
    reset();
    onClose();
  };

  const handleSave = () => (advanceMode ? saveAdvance() : saveMiscIncome());

  const advanceTotal = selectedFlat ? selectedFlat.monthly_amount * advanceCount : 0;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Dark overlay — fades in independently */}
        <Animated.View
          style={[StyleSheet.absoluteFillObject, styles.backdrop, { opacity: overlayOpacity }]}
          pointerEvents="none"
        />

        {/* Tap anywhere above the sheet to close */}
        <Pressable style={{ flex: 1 }} onPress={handleClose} />

        {/* Sheet — slides up from bottom */}
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <Text style={styles.title}>{advanceMode ? "Advance payment" : "Misc income"}</Text>
            <TouchableOpacity
              onPress={() => {
                setAdvanceMode((v) => !v);
                setFlatOpen(false);
                setCountOpen(false);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.toggleLink}>
                {advanceMode ? "Misc income" : "Advance payment"}
              </Text>
            </TouchableOpacity>
          </View>

          {advanceMode ? (
            <>
              {/* Flat dropdown */}
              <Text style={styles.label}>Flat</Text>
              <TouchableOpacity
                style={styles.dropdown}
                onPress={() => {
                  setFlatOpen((v) => !v);
                  setCountOpen(false);
                }}
                activeOpacity={0.75}
              >
                <Text style={[styles.dropdownText, !selectedFlat && styles.dropdownPlaceholder]}>
                  {selectedFlat
                    ? `${selectedFlat.flat_number} · ${selectedFlat.owner_name}`
                    : "Choose flat"}
                </Text>
                <View style={{ transform: [{ rotate: flatOpen ? "180deg" : "0deg" }] }}>
                  <ChevronDownIcon size={16} color="#525261" />
                </View>
              </TouchableOpacity>
              {flatOpen && (
                <View style={styles.dropdownList}>
                  <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
                    {flats.map((f) => (
                      <TouchableOpacity
                        key={f.id}
                        style={[styles.dropdownItem, f.id === flatId && styles.dropdownItemActive]}
                        onPress={() => {
                          setFlatId(f.id);
                          setFlatOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            f.id === flatId && styles.dropdownItemTextActive,
                          ]}
                        >
                          {f.flat_number} · {f.owner_name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Months dropdown */}
              <Text style={[styles.label, { marginTop: 16 }]}>Number of months</Text>
              <TouchableOpacity
                style={styles.dropdown}
                onPress={() => {
                  setCountOpen((v) => !v);
                  setFlatOpen(false);
                }}
                activeOpacity={0.75}
              >
                <Text style={styles.dropdownText}>
                  {advanceCount} month{advanceCount !== 1 ? "s" : ""}
                </Text>
                <View style={{ transform: [{ rotate: countOpen ? "180deg" : "0deg" }] }}>
                  <ChevronDownIcon size={16} color="#525261" />
                </View>
              </TouchableOpacity>
              {countOpen && (
                <View style={styles.dropdownList}>
                  <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
                    {ADVANCE_COUNTS.map((n) => (
                      <TouchableOpacity
                        key={n}
                        style={[styles.dropdownItem, n === advanceCount && styles.dropdownItemActive]}
                        onPress={() => {
                          setAdvanceCount(n);
                          setCountOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            n === advanceCount && styles.dropdownItemTextActive,
                          ]}
                        >
                          {n} month{n !== 1 ? "s" : ""}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Total hint */}
              {selectedFlat && (
                <Text style={styles.totalHint}>
                  Total {formatRupees(advanceTotal)} · {formatRupees(selectedFlat.monthly_amount)}/month
                </Text>
              )}

              {/* Payment mode */}
              <Text style={[styles.label, { marginTop: 16 }]}>Payment mode</Text>
              <View style={styles.modeRow}>
                <TouchableOpacity
                  style={[styles.modeBtn, mode === "upi" && styles.modeBtnActive]}
                  onPress={() => setMode("upi")}
                  activeOpacity={0.75}
                >
                  <WalletIcon size={16} color={mode === "upi" ? "#4f46e5" : "#525261"} />
                  <Text style={[styles.modeBtnText, mode === "upi" && styles.modeBtnTextActive]}>
                    UPI
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeBtn, mode === "cash" && styles.modeBtnActive]}
                  onPress={() => setMode("cash")}
                  activeOpacity={0.75}
                >
                  <CashIcon size={16} color={mode === "cash" ? "#4f46e5" : "#525261"} />
                  <Text style={[styles.modeBtnText, mode === "cash" && styles.modeBtnTextActive]}>
                    Cash
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.label}>Amount (₹)</Text>
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={setAmount}
                keyboardType="number-pad"
                placeholder="Enter amount"
                placeholderTextColor="#c5c5d0"
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, { height: 72, textAlignVertical: "top" }]}
                value={description}
                onChangeText={setDescription}
                placeholder="e.g. Parking fee, temple donation..."
                placeholderTextColor="#c5c5d0"
                multiline
              />

              <Text style={styles.label}>Payment mode</Text>
              <View style={styles.modeRow}>
                <TouchableOpacity
                  style={[styles.modeBtn, mode === "upi" && styles.modeBtnActive]}
                  onPress={() => setMode("upi")}
                  activeOpacity={0.75}
                >
                  <WalletIcon size={16} color={mode === "upi" ? "#4f46e5" : "#525261"} />
                  <Text style={[styles.modeBtnText, mode === "upi" && styles.modeBtnTextActive]}>
                    UPI
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeBtn, mode === "cash" && styles.modeBtnActive]}
                  onPress={() => setMode("cash")}
                  activeOpacity={0.75}
                >
                  <CashIcon size={16} color={mode === "cash" ? "#4f46e5" : "#525261"} />
                  <Text style={[styles.modeBtnText, mode === "cash" && styles.modeBtnTextActive]}>
                    Cash
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <TouchableOpacity
            style={[styles.saveBtn, !canSave && styles.saveBtnDisabled, { marginTop: 20 }]}
            onPress={handleSave}
            disabled={!canSave || saving}
            activeOpacity={0.8}
          >
            <Text style={styles.saveBtnText}>{saving ? "Saving…" : "Save"}</Text>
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  title: {
    fontSize: 16,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
  },
  toggleLink: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#4f46e5",
  },
  label: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#525261",
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#111118",
    marginBottom: 16,
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  dropdownText: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#111118",
    flex: 1,
  },
  dropdownPlaceholder: {
    color: "#c5c5d0",
  },
  dropdownList: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownItemActive: {
    backgroundColor: "#eef2ff",
  },
  dropdownItemText: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  dropdownItemTextActive: {
    color: "#4f46e5",
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  totalHint: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
    marginTop: 10,
  },
  modeRow: {
    flexDirection: "row",
    gap: 10,
  },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#f9fafb",
  },
  modeBtnActive: {
    borderColor: "#4f46e5",
    backgroundColor: "#eef2ff",
  },
  modeBtnText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  modeBtnTextActive: {
    color: "#4f46e5",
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
