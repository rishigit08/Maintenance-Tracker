import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Animated,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { WalletIcon, CashIcon, ChevronDownIcon, TransferIcon, ChevronRightIcon, ShieldPersonIcon, CleaningServicesIcon, EngineeringIcon, BoltIcon, WaterEcIcon, ReceiptIcon } from "@/components/icons/AppIcons";
import { RollingAmount } from "@/components/RollingAmount";
import Loader from "@/components/Loader";
import { useFocusEffect } from "expo-router";
import { supabase } from "@/lib/supabase";
import {
  getCurrentMonth,
  getFirstDayOfMonth,
  getLastDayOfMonth,
  formatRupees,
} from "@/lib/formatters";
import { Expense } from "@/types";
import MonthPicker from "@/components/MonthPicker";
import { syncBalanceForward } from "@/lib/balance";

// ─── Constants ────────────────────────────────────────────────────────────────

const BG = "#ffffff";
const BG_ELEVATED = "#ffffff";
const BG_CARD = "#f0f2f6";
const TEXT = "#111118";
const TEXT_MUTED = "#525261";
const DIVIDER = "#dadada";
const BORDER = "#c8cbd4";
const ACCENT = "#4f46e5";

const MONTH_ABBR = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec",
];

// "2026-06-09" → "Jun 2026"
function dateToMonth(dateStr: string): string {
  const [year, m] = dateStr.split("-");
  return `${MONTH_ABBR[parseInt(m) - 1]} ${year}`;
}

const nativeDriver = Platform.OS !== "web";

function AnimatedRow({ index, animKey, children }: { index: number; animKey: number; children: React.ReactNode }) {
  const translateY = React.useRef(new Animated.Value(28)).current;
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    translateY.setValue(28);
    opacity.setValue(0);
    const delay = Math.min(index, 10) * 40;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, delay, useNativeDriver: nativeDriver }),
      Animated.timing(translateY, { toValue: 0, duration: 320, delay, useNativeDriver: nativeDriver }),
    ]).start();
  }, [animKey]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

const QUICK_FILTERS = [
  { label: "Security",       description: "Security salary",    amount: "24000", Icon: ShieldPersonIcon    },
  { label: "Housekeeping",   description: "Housekeeping salary",amount: "6000",  Icon: CleaningServicesIcon },
  { label: "Supervisor",     description: "Supervisor salary",  amount: "5000",  Icon: EngineeringIcon     },
  { label: "E-bill",         description: "Building EB bill",   amount: "",      Icon: BoltIcon            },
  { label: "Sumpwell e-bill",description: "Sumpwell EB bill",   amount: "",      Icon: WaterEcIcon         },
];

function getExpenseIcon(description: string) {
  const lower = description.toLowerCase();
  const match = QUICK_FILTERS.find((f) => lower.includes(f.description.toLowerCase()));
  return match ? match.Icon : ReceiptIcon;
}

function formatDay(dateStr: string): string {
  const [, m, d] = dateStr.split("-");
  return `${parseInt(d)} ${MONTH_ABBR[parseInt(m) - 1]}`;
}

// ─── Expense Bottom Sheet ─────────────────────────────────────────────────────

interface SheetState {
  visible: boolean;
  expense: Expense | null;
  prefillDesc: string;
  prefillAmt: string;
}

function ExpenseSheet({
  state,
  onClose,
  onSaved,
}: {
  state: SheetState;
  onClose: () => void;
  onSaved: () => void;
}) {
  const translateY = useRef(new Animated.Value(700)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"upi" | "cash">("cash");
  const [saving, setSaving] = useState(false);
  const [transferMode, setTransferMode] = useState(false);

  const { visible, expense, prefillDesc, prefillAmt } = state;

  useEffect(() => {
    if (visible) {
      setDesc(expense?.description ?? prefillDesc);
      setAmount(expense ? String(expense.amount) : prefillAmt);
      setMode(expense?.payment_mode ?? "cash");
      setTransferMode(false);
    }
  }, [visible, expense, prefillDesc, prefillAmt]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: visible ? 1 : 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: visible ? 0 : 700,
        useNativeDriver: true,
        damping: 22,
        stiffness: 220,
      }),
    ]).start();
  }, [visible]);

  const handleSave = async () => {
    const amt = parseFloat(amount);
    const today = new Date().toISOString().split("T")[0];

    // Balance transfer — moves cash → online, no expense entry created.
    if (transferMode) {
      if (!amt || amt <= 0) return;
      setSaving(true);
      const { error } = await supabase.from("balance_transfers").insert({
        amount: amt,
        date: today,
        month: dateToMonth(today),
      });
      setSaving(false);
      if (error) {
        Alert.alert("Error", "Could not save. Ensure the balance_transfers table exists in Supabase.");
        return;
      }
      await syncBalanceForward(dateToMonth(today));
      onClose();
      onSaved();
      return;
    }

    const trimmed = desc.trim();
    if (!trimmed || !amt || amt <= 0) return;
    setSaving(true);
    if (expense) {
      await supabase.from("expenses").update({
        description: trimmed,
        amount: amt,
        payment_mode: mode,
      }).eq("id", expense.id);
      await syncBalanceForward(dateToMonth(expense.date));
    } else {
      await supabase.from("expenses").insert({
        description: trimmed,
        amount: amt,
        payment_mode: mode,
        date: today,
        category: "operational",
        expense_type: "variable",
        paid_by: "treasurer",
      });
      await syncBalanceForward(dateToMonth(today));
    }
    setSaving(false);
    onClose();
    onSaved();
  };

  const canSave = transferMode
    ? parseFloat(amount) > 0
    : desc.trim().length > 0 && parseFloat(amount) > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={{ flex: 1 }}>
        {/* Dark overlay — fades in independently */}
        <Animated.View
          style={[StyleSheet.absoluteFillObject, { backgroundColor: "rgba(0,0,0,0.4)", opacity: overlayOpacity }]}
          pointerEvents="none"
        />
        {/* Tap above sheet to close */}
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        {/* Sheet — slides up */}
        <Pressable onPress={() => {}}>
          <Animated.View style={[sh.sheet, { transform: [{ translateY }] }]}>
            <View style={sh.handle} />

            <View style={sh.headerRow}>
              <Text style={sh.title}>
                {transferMode ? "Balance transfer" : expense ? "Edit expense" : "Log expense"}
              </Text>
              {!expense && (
                <TouchableOpacity
                  onPress={() => setTransferMode((v) => !v)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={sh.transferLink}>
                    {transferMode ? "Expense" : "Balance transfer"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {transferMode ? (
              <>
                <Text style={sh.label}>Amount (₹)</Text>
                <TextInput
                  style={sh.amountInputFull}
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="Enter amount"
                  placeholderTextColor="#c5c5d0"
                  keyboardType="numeric"
                />
              </>
            ) : (
              <>
                <Text style={sh.label}>Description</Text>
                <TextInput
                  style={sh.input}
                  value={desc}
                  onChangeText={setDesc}
                  placeholder="e.g. Lift AMC"
                  placeholderTextColor="#c5c5d0"
                />

                <Text style={sh.label}>Amount (₹)</Text>
                <TextInput
                  style={sh.amountInputFull}
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="Enter amount"
                  placeholderTextColor="#c5c5d0"
                  keyboardType="numeric"
                />

                <Text style={sh.label}>Payment mode</Text>
                <View style={sh.modeRow}>
                  <TouchableOpacity
                    style={[sh.modeBtn, mode === "upi" && sh.modeBtnOn]}
                    onPress={() => setMode("upi")}
                    activeOpacity={0.75}
                  >
                    <WalletIcon size={16} color={mode === "upi" ? "#4f46e5" : "#525261"} />
                    <Text style={[sh.modeBtnText, mode === "upi" && sh.modeBtnTextOn]}>
                      Online
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[sh.modeBtn, mode === "cash" && sh.modeBtnOn]}
                    onPress={() => setMode("cash")}
                    activeOpacity={0.75}
                  >
                    <CashIcon size={16} color={mode === "cash" ? "#4f46e5" : "#525261"} />
                    <Text style={[sh.modeBtnText, mode === "cash" && sh.modeBtnTextOn]}>
                      Cash
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <TouchableOpacity
              style={[sh.saveBtn, !canSave && sh.saveBtnDisabled]}
              onPress={handleSave}
              disabled={!canSave || saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={sh.saveBtnText}>Save</Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        </Pressable>
      </View>
    </Modal>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ExpensesScreen() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const firstDay = getFirstDayOfMonth(selectedMonth);
  const lastDay = getLastDayOfMonth(selectedMonth);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [animKey, setAnimKey] = useState(0);
  const [sheetState, setSheetState] = useState<SheetState>({
    visible: false,
    expense: null,
    prefillDesc: "",
    prefillAmt: "",
  });

  const fetchExpenses = useCallback(async () => {
    const { data } = await supabase
      .from("expenses")
      .select("*")
      .gte("date", firstDay)
      .lte("date", lastDay)
      .order("date", { ascending: false });
    setExpenses((data as Expense[]) ?? []);
  }, [firstDay, lastDay]);

  const load = useCallback(async () => {
    setLoading(true);
    await fetchExpenses();
    setLoading(false);
  }, [fetchExpenses]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchExpenses();
    setRefreshing(false);
  }, [fetchExpenses]);

  useEffect(() => { load(); }, [load]);

  // Reset to the current month whenever the tab regains focus.
  useFocusEffect(
    useCallback(() => {
      setSelectedMonth(getCurrentMonth());
      setAnimKey((k) => k + 1);
    }, [])
  );

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  const openAdd = (prefillDesc = "", prefillAmt = "") =>
    setSheetState({ visible: true, expense: null, prefillDesc, prefillAmt });

  const openEdit = (expense: Expense) =>
    setSheetState({ visible: true, expense, prefillDesc: "", prefillAmt: "" });

  const closeSheet = () => setSheetState((s) => ({ ...s, visible: false }));

  const handleDelete = (id: string) => setPendingDeleteId(id);

  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    // Capture the date before deleting so we can sync the right month
    const target = expenses.find((e) => e.id === pendingDeleteId);
    await supabase.from("expenses").delete().eq("id", pendingDeleteId);
    if (target) await syncBalanceForward(dateToMonth(target.date));
    setPendingDeleteId(null);
    await fetchExpenses();
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Text style={styles.headerTitle}>Expenses</Text>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => openAdd()}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={15} color="#ffffff" />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.headerBottomRow}>
            <RollingAmount value={formatRupees(total)} style={styles.totalAmt} />
            <Text style={styles.dotSep}>·</Text>
            <TouchableOpacity
              style={styles.monthFilter}
              onPress={() => setMonthPickerVisible(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.monthFilterText}>{selectedMonth}</Text>
              <ChevronDownIcon size={16} color="#525261" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Scrollable content */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={ACCENT}
              colors={[ACCENT]}
            />
          }
          contentContainerStyle={styles.scrollContent}
        >
          {/* Quick filter pills */}
          <View style={styles.filtersWrap}>
            {QUICK_FILTERS.map((f) => (
              <TouchableOpacity
                key={f.label}
                style={styles.filterPill}
                onPress={() => openAdd(f.description, f.amount)}
                activeOpacity={0.7}
              >
                <f.Icon size={16} color="#525261" />
                <Text style={styles.filterPillText}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Logged expenses */}
          {loading ? (
            <View style={styles.loader}>
              <Loader />
            </View>
          ) : expenses.length > 0 ? (
            <>
              {expenses.map((exp, i) => (
                <AnimatedRow key={exp.id} index={i} animKey={animKey}>
                  <>
                  <View style={styles.expRow}>
                    <TouchableOpacity
                      style={styles.expContent}
                      onPress={() => handleDelete(exp.id)}
                      activeOpacity={0.75}
                    >
                      <View style={styles.expLeft}>
                        <View style={styles.expDescRow}>
                          {(() => { const Icon = getExpenseIcon(exp.description); return Icon ? <Icon size={20} color="#111118" /> : null; })()}
                          <Text style={styles.expDesc}>{exp.description}</Text>
                        </View>
                        <Text style={styles.expDate}>{formatDay(exp.date)}</Text>
                      </View>
                      <View style={styles.expMeta}>
                        <Text style={styles.expAmt}>
                          {formatRupees(exp.amount)}
                        </Text>
                        <Text style={styles.expMode}>
                          {exp.payment_mode === "upi" ? "Online" : "Cash"}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => openEdit(exp)}
                      hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
                      style={styles.deleteBtn}
                    >
                      <ChevronRightIcon size={18} color="#c5c5d0" />
                    </TouchableOpacity>
                  </View>
                  {i < expenses.length - 1 && (
                    <View style={styles.rowDivider} />
                  )}
                  </>
                </AnimatedRow>
              ))}
            </>
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No expenses logged in {selectedMonth}.</Text>
            </View>
          )}
        </ScrollView>


      </SafeAreaView>

      <ExpenseSheet
        state={sheetState}
        onClose={closeSheet}
        onSaved={fetchExpenses}
      />

      <MonthPicker
        visible={monthPickerVisible}
        selectedMonth={selectedMonth}
        onSelect={setSelectedMonth}
        onClose={() => setMonthPickerVisible(false)}
      />

      {/* Delete confirmation dialog */}
      <Modal
        visible={!!pendingDeleteId}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingDeleteId(null)}
      >
        <View style={styles.dialogOverlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Delete expense?</Text>
            <Text style={styles.dialogBody}>This cannot be undone.</Text>
            <View style={styles.dialogActions}>
              <TouchableOpacity
                style={styles.dialogCancelBtn}
                onPress={() => setPendingDeleteId(null)}
                activeOpacity={0.75}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dialogDeleteBtn}
                onPress={confirmDelete}
                activeOpacity={0.75}
              >
                <Text style={styles.dialogDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },

  header: {
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 14,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  headerBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: TEXT,
    letterSpacing: -0.3,
  },
  totalAmt: {
    fontSize: 16,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#dc2626",
    letterSpacing: -0.8,
  },
  totalMonthText: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT_MUTED,
  },
  dotSep: {
    fontSize: 14,
    color: TEXT_MUTED,
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  monthFilter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  monthFilterText: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT_MUTED,
  },
  emptyWrap: {
    paddingVertical: 48,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#9ca3af",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ACCENT,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 4,
  },
  addBtnText: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#ffffff",
  },

  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: DIVIDER,
  },

  scrollContent: { paddingBottom: 40 },

  filtersWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 10,
  },
  filterPill: {
    backgroundColor: BG_CARD,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  filterPillText: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT,
  },

  sectionHeader: {
    fontSize: 11,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: TEXT_MUTED,
    letterSpacing: 0.5,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
  },

  loader: { paddingVertical: 40, alignItems: "center" },

  expRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    paddingRight: 0,
  },
  expContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },
  expLeft: { flex: 1 },
  expDescRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  expDesc: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: TEXT,
  },
  expDate: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT_MUTED,
    paddingLeft: 26,
  },
  expMeta: {
    alignItems: "flex-end",
    gap: 3,
    marginRight: 12,
  },
  expAmt: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: TEXT,
  },
  expMode: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#dc2626",
  },
  deleteBtn: {
    paddingRight: 14,
    paddingLeft: 0,
  },

  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: DIVIDER,
    marginHorizontal: 20,
  },

  // Delete confirmation dialog
  dialogOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  dialog: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 24,
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  dialogTitle: {
    fontSize: 17,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: TEXT,
    marginBottom: 8,
  },
  dialogBody: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT_MUTED,
    marginBottom: 24,
  },
  dialogActions: {
    flexDirection: "row",
    gap: 10,
  },
  dialogCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
  },
  dialogCancelText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT_MUTED,
  },
  dialogDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "#dc2626",
    alignItems: "center",
  },
  dialogDeleteText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#ffffff",
  },
});

const sh = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  sheet: {
    backgroundColor: BG_ELEVATED,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: DIVIDER,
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
    fontSize: 18,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: TEXT,
  },
  transferLink: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: ACCENT,
  },
  transferHint: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT_MUTED,
    marginBottom: 20,
    marginTop: -8,
  },
  label: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: TEXT_MUTED,
    letterSpacing: 0.2,
    marginBottom: 6,
  },
  input: {
    backgroundColor: BG_CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DIVIDER,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT,
    marginBottom: 16,
  },
  amountWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BG_CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DIVIDER,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT,
  },
  amountInputFull: {
    backgroundColor: BG_CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DIVIDER,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT,
    marginBottom: 16,
  },
  modeRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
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
    borderColor: BORDER,
    backgroundColor: BG_CARD,
  },
  modeBtnOn: {
    borderColor: ACCENT,
    backgroundColor: "#eef2ff",
  },
  modeBtnText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: TEXT_MUTED,
  },
  modeBtnTextOn: {
    color: ACCENT,
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  saveBtn: {
    backgroundColor: ACCENT,
    borderRadius: 14,
    paddingVertical: 16,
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
