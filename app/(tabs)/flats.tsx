import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Modal,
  Alert,
  StyleSheet,
  Animated,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { supabase } from "@/lib/supabase";
import {
  getCurrentMonth,
  getMonthRange,
  getFirstDayOfMonth,
  getLastDayOfMonth,
  formatRupees,
  getMonthRangeLabel,
  addMonths,
  dateToMonth,
} from "@/lib/formatters";
import { BUILDING_START_MONTH } from "@/lib/constants";
import { Flat, Payment, MiscIncome } from "@/types";
import { HomeIcon, ChevronRightIcon, ChevronDownIcon, RupeeIcon, ArrowBackIcon } from "@/components/icons/AppIcons";
import { RollingAmount } from "@/components/RollingAmount";
import Loader from "@/components/Loader";
import { useFocusEffect } from "expo-router";
import PaymentSheet, { PaymentTarget } from "@/components/income/PaymentSheet";
import FlatDetailModal, { FlatDetailData } from "@/components/income/FlatDetailModal";
import MiscIncomeSheet from "@/components/income/MiscIncomeSheet";
import MonthPicker from "@/components/MonthPicker";
import { syncBalanceForward } from "@/lib/balance";

/** Earliest (chronologically first) of a set of "MMM YYYY" months. */
function earliestMonth(months: string[]): string {
  return months.reduce((a, b) =>
    getFirstDayOfMonth(a) <= getFirstDayOfMonth(b) ? a : b
  );
}

type FilterTab = "all" | "due" | "paid";

interface FlatStatus {
  flat: Flat;
  isPaidThisMonth: boolean;
  overdueMonths: string[];
  totalDue: number;
}

function buildStatuses(
  flats: Flat[],
  allPayments: Payment[],
  currentMonth: string
): FlatStatus[] {
  const allMonths = getMonthRange(BUILDING_START_MONTH, currentMonth);
  return flats.map((flat) => {
    const flatPayments = allPayments.filter((p) => p.flat_id === flat.id);
    const paidMonths = new Set(flatPayments.map((p) => p.month));
    const overdueMonths = allMonths.filter((m) => !paidMonths.has(m));
    return {
      flat,
      isPaidThisMonth: paidMonths.has(currentMonth),
      overdueMonths,
      totalDue: overdueMonths.length * flat.monthly_amount,
    };
  });
}

// ─── Row ─────────────────────────────────────────────────────────────────────

function IncomeRow({
  status,
  selectMode,
  selected,
  onPress,
  onDetail,
}: {
  status: FlatStatus;
  selectMode: boolean;
  selected: boolean;
  onPress: () => void;
  onDetail: () => void;
}) {
  const { flat, isPaidThisMonth, overdueMonths, totalDue } = status;
  const count = overdueMonths.length;
  const rangeLabel = useMemo(() => getMonthRangeLabel(overdueMonths), [overdueMonths]);

  return (
    <View style={[styles.row, selected && styles.rowSelected]}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        style={styles.rowInner}
      >
        {/* Select radio — only due flats can be selected */}
        {selectMode && !isPaidThisMonth && (
          <View style={[styles.radio, selected ? styles.radioOn : styles.radioOff]}>
            {selected && <Text style={styles.radioCheck}>✓</Text>}
          </View>
        )}

        {/* Left: flat info — 148px fixed, matches Figma / YetToPayList */}
        <View style={styles.rowLeft}>
          <View style={styles.flatNumRow}>
            <HomeIcon size={20} color="#111118" />
            <Text style={styles.flatNumber} numberOfLines={1}>
              {flat.flat_number}
            </Text>
          </View>
          <Text style={styles.ownerName} numberOfLines={1}>
            {flat.owner_name}
          </Text>
        </View>

        {/* Center: fixed-flex column keeps right column aligned regardless of badge */}
        <View style={styles.durationCol}>
          {!isPaidThisMonth && count > 0 && (
            <View style={styles.durationBadge}>
              <Text style={styles.durationText}>{count}m</Text>
            </View>
          )}
        </View>

        {/* Right: amount + badge (due) or just Paid pill */}
        <View style={styles.rowRight}>
          {!isPaidThisMonth && count > 0 ? (
            <>
              <Text style={styles.dueAmount}>{formatRupees(totalDue)}</Text>
              <View style={styles.rangeBadge}>
                <Text style={styles.rangeText}>{rangeLabel}</Text>
              </View>
            </>
          ) : (
            <View style={styles.paidBadge}>
              <Text style={styles.paidText}>Paid</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>

      {/* Detail chevron — tappable separately, always shown */}
      {!selectMode && (
        <TouchableOpacity
          onPress={onDetail}
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
          style={styles.chevronBtn}
        >
          <ChevronRightIcon size={18} color="#c5c5d0" />
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── AnimatedRow ─────────────────────────────────────────────────────────────

const nativeDriver = Platform.OS !== "web";

function AnimatedRow({ index, animKey, children }: { index: number; animKey: number; children: React.ReactNode }) {
  const translateY = React.useRef(new Animated.Value(28)).current;
  const opacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    translateY.setValue(28);
    opacity.setValue(0);
    const delay = Math.min(index, 10) * 40;
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        delay,
        useNativeDriver: nativeDriver,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 320,
        delay,
        useNativeDriver: nativeDriver,
      }),
    ]).start();
  }, [animKey]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

// ─── MiscIncomeRow ────────────────────────────────────────────────────────────

function MiscIncomeRow({
  item,
  onPress,
  onDetail,
}: {
  item: MiscIncome;
  onPress: () => void;
  onDetail: () => void;
}) {
  return (
    <View style={styles.row}>
      <TouchableOpacity activeOpacity={0.75} onPress={onPress} style={styles.rowInner}>
        <View style={styles.rowLeft}>
          <View style={styles.flatNumRow}>
            <RupeeIcon size={18} color="#111118" />
            <Text style={styles.flatNumber} numberOfLines={1}>Misc</Text>
          </View>
          <Text style={styles.ownerName} numberOfLines={1}>{item.description}</Text>
        </View>
        <View style={styles.durationCol} />
        <View style={styles.rowRight}>
          <Text style={[styles.dueAmount, { color: "#16a34a" }]}>{formatRupees(item.amount)}</Text>
          <View style={styles.paidBadge}>
            <Text style={styles.paidText}>Paid</Text>
          </View>
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onDetail}
        hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
        style={styles.chevronBtn}
      >
        <ChevronRightIcon size={18} color="#c5c5d0" />
      </TouchableOpacity>
    </View>
  );
}

// ─── MiscDetailScreen ────────────────────────────────────────────────────────

function MiscDetailScreen({
  item,
  onClose,
  onSaved,
}: {
  item: MiscIncome;
  onClose: () => void;
  onSaved: (updated: MiscIncome) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [editDesc, setEditDesc] = useState(item.description);
  const [editAmt, setEditAmt] = useState(String(item.amount));
  const [saving, setSaving] = useState(false);

  const translateY = React.useRef(new Animated.Value(600)).current;
  const overlayOpacity = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: editing ? 1 : 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: editing ? 0 : 600,
        damping: 22,
        stiffness: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [editing]);

  const closeSheet = () => {
    setEditing(false);
    setEditDesc(item.description);
    setEditAmt(String(item.amount));
  };

  const handleSave = async () => {
    const amt = parseInt(editAmt, 10);
    if (!amt || amt <= 0) {
      Alert.alert("Invalid amount", "Please enter a valid amount.");
      return;
    }
    if (!editDesc.trim()) {
      Alert.alert("Missing description", "Please add a description.");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("custom_income")
      .update({ description: editDesc.trim(), amount: amt })
      .eq("id", item.id);
    setSaving(false);
    if (error) {
      Alert.alert("Error", "Could not save changes.");
      return;
    }
    setEditing(false);
    await onSaved({ ...item, description: editDesc.trim(), amount: amt });
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.detailContainer}>
        <TouchableOpacity style={styles.navRow} onPress={onClose} activeOpacity={0.7}>
          <ArrowBackIcon size={20} color="#4f46e5" />
          <Text style={styles.navLabel}>Income</Text>
        </TouchableOpacity>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailTitle}>Misc payment</Text>
            <Text style={styles.detailMonth}>{item.month}</Text>
          </View>

          <View style={styles.miscDetailStatusRow}>
            <Text style={styles.miscDetailDescription}>{item.description}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 }}>
              <Text style={styles.miscDetailAmount}>{formatRupees(item.amount)}</Text>
              <View style={styles.paidBadge}>
                <Text style={styles.paidText}>{item.payment_mode === "upi" ? "UPI" : "Cash"}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.miscEditBtn} onPress={() => setEditing(true)} activeOpacity={0.8}>
              <Text style={styles.miscEditBtnText}>Edit details</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Edit bottom sheet */}
        <Animated.View
          style={[StyleSheet.absoluteFillObject, styles.miscSheetBackdrop, { opacity: overlayOpacity }]}
          pointerEvents="none"
        />
        {editing && (
          <Pressable style={StyleSheet.absoluteFillObject} onPress={closeSheet} />
        )}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.miscSheetKAV}
        >
          <Animated.View style={[styles.miscSheet, { transform: [{ translateY }] }]}>
            <View style={styles.miscSheetHandle} />
            <Text style={styles.miscSheetTitle}>Edit payment</Text>

            <Text style={styles.miscSheetLabel}>Description</Text>
            <TextInput
              style={[styles.miscSheetInput, { height: 72, textAlignVertical: "top" }]}
              value={editDesc}
              onChangeText={setEditDesc}
              multiline
            />

            <Text style={styles.miscSheetLabel}>Amount (₹)</Text>
            <TextInput
              style={styles.miscSheetInput}
              value={editAmt}
              onChangeText={setEditAmt}
              keyboardType="number-pad"
            />

            <TouchableOpacity
              style={[styles.miscSheetSaveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.8}
            >
              <Text style={styles.miscSheetSaveBtnText}>{saving ? "Saving…" : "Save"}</Text>
            </TouchableOpacity>
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function IncomeScreen() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [flats, setFlats] = useState<Flat[]>([]);
  const [allPayments, setAllPayments] = useState<Payment[]>([]);

  const [filter, setFilter] = useState<FilterTab>("all");
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [miscIncomes, setMiscIncomes] = useState<MiscIncome[]>([]);
  const [miscDetail, setMiscDetail] = useState<MiscIncome | null>(null);
  const [miscDeleteTarget, setMiscDeleteTarget] = useState<MiscIncome | null>(null);

  const [paymentTargets, setPaymentTargets] = useState<PaymentTarget[] | null>(null);
  const [detailData, setDetailData] = useState<FlatDetailData | null>(null);
  const [showMisc, setShowMisc] = useState(false);
  const [resetTarget, setResetTarget] = useState<Flat | null>(null);
  const [animKey, setAnimKey] = useState(0);

  // ── Data ──────────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    const [flatsRes, paymentsRes, miscRes] = await Promise.all([
      supabase.from("flats").select("*").eq("is_active", true),
      supabase.from("payments").select("*"),
      supabase.from("custom_income").select("*").eq("month", selectedMonth).order("date", { ascending: true }),
    ]);
    setLoadError(flatsRes.error ? flatsRes.error.message ?? "Could not load flats." : null);
    const sortedFlats = ((flatsRes.data as Flat[]) ?? [])
      .slice()
      .sort((a, b) => a.flat_number.localeCompare(b.flat_number, undefined, { numeric: true }));
    setFlats(sortedFlats);
    setAllPayments((paymentsRes.data as Payment[]) ?? []);
    setMiscIncomes((miscRes.data as MiscIncome[]) ?? []);
  }, [selectedMonth]);

  const load = useCallback(async () => {
    setLoading(true);
    await fetchData();
    setLoading(false);
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  useEffect(() => { load(); }, [load]);

  // Reset to the current month whenever the tab regains focus.
  useFocusEffect(
    useCallback(() => {
      setSelectedMonth(getCurrentMonth());
      setAnimKey((k) => k + 1);
    }, [])
  );

  // ── Derived state ─────────────────────────────────────────────────────────

  const statuses = useMemo(
    () => buildStatuses(flats, allPayments, selectedMonth),
    [flats, allPayments, selectedMonth]
  );

  const firstDay = getFirstDayOfMonth(selectedMonth);
  const lastDay = getLastDayOfMonth(selectedMonth);

  const monthlyIncome = useMemo(
    () =>
      allPayments
        .filter((p) => p.date >= firstDay && p.date <= lastDay)
        .reduce((sum, p) => sum + p.amount, 0) +
      miscIncomes.reduce((sum, m) => sum + m.amount, 0),
    [allPayments, firstDay, lastDay, miscIncomes]
  );

  const filtered = useMemo(() => {
    if (selectMode) return statuses.filter((s) => !s.isPaidThisMonth);
    if (filter === "due") return statuses.filter((s) => !s.isPaidThisMonth);
    if (filter === "paid") return statuses.filter((s) => s.isPaidThisMonth);
    return statuses;
  }, [statuses, filter, selectMode]);

  const dueCount = useMemo(() => statuses.filter((s) => !s.isPaidThisMonth).length, [statuses]);
  const paidCount = useMemo(() => statuses.filter((s) => s.isPaidThisMonth).length, [statuses]);

  const emptyMessage = loadError
    ? loadError
    : filter === "due"
    ? "All flats paid 🎉"
    : filter === "paid"
    ? "No flats paid yet."
    : "No flats found. Add residents from All Flats.";

  // ── Select mode ───────────────────────────────────────────────────────────

  const enterSelectMode = () => { setSelectMode(true); setSelectedIds(new Set()); };
  const exitSelectMode  = () => { setSelectMode(false); setSelectedIds(new Set()); };

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const selectedStatuses = statuses.filter((s) => selectedIds.has(s.flat.id));
  const selectedTotal = selectedStatuses.reduce((sum, s) => sum + s.totalDue, 0);

  // ── Actions ───────────────────────────────────────────────────────────────

  const handlePay = async (mode: "upi" | "cash") => {
    if (!paymentTargets) return;
    const today = new Date().toISOString().split("T")[0];
    const records = paymentTargets.flatMap((t) =>
      t.overdueMonths.map((month) => ({
        flat_id: t.flat.id,
        amount: t.flat.monthly_amount,
        month,
        payment_mode: mode,
        collected_by: "supervisor" as const,
        date: today,
      }))
    );
    if (records.length > 0) {
      await supabase.from("payments").insert(records);
      // Cash-basis: the money is recognised in the month it was received (the
      // payment date = today), not the months the dues cover. Cascade forward
      // from that month so it and every later month stay in sync.
      await syncBalanceForward(dateToMonth(today));
    }
    setPaymentTargets(null);
    exitSelectMode();
    await fetchData();
  };

  const handleAdvancePay = async (count: number, mode: "upi" | "cash") => {
    if (!paymentTargets || paymentTargets.length !== 1) return;
    const target = paymentTargets[0];
    const flat = target.flat;
    const today = new Date().toISOString().split("T")[0];

    // Months already paid for this flat — so advance never duplicates a record.
    const paidMonths = new Set(
      allPayments.filter((p) => p.flat_id === flat.id).map((p) => p.month)
    );

    // Anchor: first overdue month if any, else the month after the viewed month.
    const startMonth = target.overdueMonths[0] ?? addMonths(selectedMonth, 1);

    // Collect `count` consecutive unpaid months starting from the anchor.
    const months: string[] = [];
    let offset = 0;
    while (months.length < count) {
      const m = addMonths(startMonth, offset);
      if (!paidMonths.has(m)) months.push(m);
      offset++;
    }

    const records = months.map((month) => ({
      flat_id: flat.id,
      amount: flat.monthly_amount,
      month,
      payment_mode: mode,
      collected_by: "supervisor" as const,
      date: today,
    }));

    await supabase.from("payments").insert(records);
    // Recognised in the month the money was received (today), not the covered months.
    await syncBalanceForward(dateToMonth(today));

    setPaymentTargets(null);
    exitSelectMode();
    await fetchData();
  };

  const openSinglePayment = (s: FlatStatus) => {
    if (s.overdueMonths.length === 0) return;
    setPaymentTargets([{ flat: s.flat, overdueMonths: s.overdueMonths, totalDue: s.totalDue }]);
  };

  const openBulkPayment = () => {
    const targets = selectedStatuses
      .filter((s) => s.overdueMonths.length > 0)
      .map((s) => ({ flat: s.flat, overdueMonths: s.overdueMonths, totalDue: s.totalDue }));
    if (targets.length > 0) setPaymentTargets(targets);
  };

  const handleUnmarkPaid = (flat: Flat) => {
    setResetTarget(flat);
  };

  const handleResetConfirm = async () => {
    if (!resetTarget) return;
    // Capture the payment dates first — removing them un-recognises the cash in
    // the month it was received (its date), which may differ from selectedMonth.
    const { data: removed } = await supabase
      .from("payments")
      .select("date")
      .eq("flat_id", resetTarget.id)
      .eq("month", selectedMonth);
    await supabase
      .from("payments")
      .delete()
      .eq("flat_id", resetTarget.id)
      .eq("month", selectedMonth);
    const months = ((removed ?? []) as { date: string }[]).map((p) => dateToMonth(p.date));
    await syncBalanceForward(months.length > 0 ? earliestMonth(months) : selectedMonth);
    setResetTarget(null);
    await fetchData();
  };

  const handleMiscDeleteConfirm = async () => {
    if (!miscDeleteTarget) return;
    await supabase.from("custom_income").delete().eq("id", miscDeleteTarget.id);
    // Recognised by the date received, not the covered month.
    await syncBalanceForward(dateToMonth(miscDeleteTarget.date));
    setMiscDeleteTarget(null);
    await fetchData();
  };

  const openDetail = (s: FlatStatus) => {
    setDetailData({
      flat: s.flat,
      overdueMonths: s.overdueMonths,
      totalDue: s.totalDue,
      isPaidThisMonth: s.isPaidThisMonth,
    });
  };

  const handleRowPress = (s: FlatStatus) => {
    if (selectMode) {
      // Only let due flats be selected
      if (!s.isPaidThisMonth) toggleSelect(s.flat.id);
    } else if (s.isPaidThisMonth) {
      handleUnmarkPaid(s.flat);
    } else {
      openSinglePayment(s);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  const tabLabel = (tab: FilterTab) => {
    if (tab === "due") return loading ? "Due" : `Due (${dueCount})`;
    if (tab === "paid") return loading ? "Paid" : `Paid (${paidCount})`;
    return "All";
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Text style={styles.headerTitle}>Income</Text>
            <TouchableOpacity onPress={selectMode ? exitSelectMode : enterSelectMode}>
              <Text style={[styles.headerAction, { color: selectMode ? "#dc2626" : "#4f46e5" }]}>
                {selectMode ? "Cancel" : "Select"}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.headerBottomRow}>
            <RollingAmount value={formatRupees(monthlyIncome)} style={styles.incomeTotal} />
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

        {/* Filter tabs — hidden during select mode */}
        {!selectMode && (
          <View style={styles.tabs}>
            {(["all", "due", "paid"] as FilterTab[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setFilter(tab)}
                style={[styles.tab, filter === tab && styles.tabActive]}
                activeOpacity={0.75}
              >
                <Text style={[styles.tabText, filter === tab && styles.tabTextActive]}>
                  {tabLabel(tab)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* List */}
        {loading ? (
          <View style={styles.loader}>
            <Loader />
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#4f46e5"
                colors={["#4f46e5"]}
              />
            }
            contentContainerStyle={{ paddingBottom: 100 }}
          >
            {/* Misc income entries — always shown at top, hidden during select mode */}
            {!selectMode && miscIncomes.map((item, i) => (
              <AnimatedRow key={item.id} index={i} animKey={animKey}>
                <View style={(i < miscIncomes.length - 1 || filtered.length > 0) ? styles.rowWrap : undefined}>
                  <MiscIncomeRow
                    item={item}
                    onPress={() => setMiscDeleteTarget(item)}
                    onDetail={() => setMiscDetail(item)}
                  />
                </View>
              </AnimatedRow>
            ))}

            {filtered.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>{emptyMessage}</Text>
              </View>
            ) : (
              filtered.map((s, i) => (
                <AnimatedRow key={s.flat.id} index={miscIncomes.length + i} animKey={animKey}>
                  <View style={i < filtered.length - 1 ? styles.rowWrap : undefined}>
                    <IncomeRow
                      status={s}
                      selectMode={selectMode}
                      selected={selectedIds.has(s.flat.id)}
                      onPress={() => handleRowPress(s)}
                      onDetail={() => openDetail(s)}
                    />
                  </View>
                </AnimatedRow>
              ))
            )}
          </ScrollView>
        )}

        {/* Bottom bar */}
        <View style={styles.bottomBar}>
          {selectMode ? (
            /* Bulk pay button */
            <TouchableOpacity
              style={[styles.bulkBtn, selectedIds.size === 0 && styles.bulkBtnDisabled]}
              onPress={openBulkPayment}
              disabled={selectedIds.size === 0}
              activeOpacity={0.8}
            >
              <Text style={styles.bulkBtnText}>
                Mark {selectedIds.size} flat{selectedIds.size !== 1 ? "s" : ""} paid
              </Text>
              {selectedIds.size > 0 && (
                <View style={styles.amountPill}>
                  <Text style={styles.amountPillText}>{formatRupees(selectedTotal)}</Text>
                </View>
              )}
            </TouchableOpacity>
          ) : (
            /* Misc income text button */
            <TouchableOpacity onPress={() => setShowMisc(true)} activeOpacity={0.7}>
              <Text style={styles.miscBtn}>+ Misc income</Text>
            </TouchableOpacity>
          )}
        </View>

      </SafeAreaView>

      {/* Sheets / Modals */}
      <PaymentSheet
        targets={paymentTargets}
        onClose={() => setPaymentTargets(null)}
        onPay={handlePay}
        onAdvancePay={handleAdvancePay}
      />

      {detailData && (
        <FlatDetailModal
          data={detailData}
          allPayments={allPayments}
          currentMonth={selectedMonth}
          onClose={() => setDetailData(null)}
          onRefresh={fetchData}
        />
      )}

      <MiscIncomeSheet
        visible={showMisc}
        currentMonth={selectedMonth}
        flats={flats}
        allPayments={allPayments}
        onClose={() => setShowMisc(false)}
        onSaved={fetchData}
      />

      <MonthPicker
        visible={monthPickerVisible}
        selectedMonth={selectedMonth}
        onSelect={setSelectedMonth}
        onClose={() => setMonthPickerVisible(false)}
      />

      {/* Misc income detail screen */}
      {miscDetail && (
        <MiscDetailScreen
          item={miscDetail}
          onClose={() => setMiscDetail(null)}
          onSaved={async (updated) => {
            setMiscDetail(updated);
            await fetchData();
          }}
        />
      )}

      {/* Reset-to-due confirmation dialog */}
      <Modal
        visible={!!resetTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setResetTarget(null)}
      >
        <View style={styles.dialogOverlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Reset to due?</Text>
            <Text style={styles.dialogBody}>
              This will remove {resetTarget?.flat_number}'s payment for {selectedMonth} and mark it as due again.
            </Text>
            <View style={styles.dialogActions}>
              <TouchableOpacity
                style={styles.dialogCancelBtn}
                onPress={() => setResetTarget(null)}
                activeOpacity={0.75}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dialogResetBtn}
                onPress={handleResetConfirm}
                activeOpacity={0.75}
              >
                <Text style={styles.dialogResetText}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Misc income undo confirmation dialog */}
      <Modal
        visible={!!miscDeleteTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setMiscDeleteTarget(null)}
      >
        <View style={styles.dialogOverlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Undo this payment?</Text>
            <Text style={styles.dialogBody}>
              This will remove the misc payment "{miscDeleteTarget?.description}" of{" "}
              {miscDeleteTarget ? formatRupees(miscDeleteTarget.amount) : ""}.
            </Text>
            <View style={styles.dialogActions}>
              <TouchableOpacity
                style={styles.dialogCancelBtn}
                onPress={() => setMiscDeleteTarget(null)}
                activeOpacity={0.75}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dialogResetBtn}
                onPress={handleMiscDeleteConfirm}
                activeOpacity={0.75}
              >
                <Text style={styles.dialogResetText}>Undo</Text>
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
  screen: { flex: 1, backgroundColor: "#ffffff" },

  // Header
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
  dotSep: {
    fontSize: 14,
    color: "#525261",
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
    color: "#525261",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
    letterSpacing: -0.3,
  },
  headerAction: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
  },
  incomeTotal: {
    fontSize: 16,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#16a34a",
    letterSpacing: -0.8,
  },
  totalMonthText: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },

  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#dadada",
  },

  // Tabs
  tabs: { flexDirection: "row", paddingHorizontal: 20, gap: 8, paddingTop: 8, marginBottom: 16 },
  tab: {
    backgroundColor: "#e8ecf3",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  tabActive: { backgroundColor: "#4f46e5" },
  tabText: { fontSize: 12, fontFamily: "PlusJakartaSans_500Medium", color: "#525261" },
  tabTextActive: { color: "#ffffff", fontFamily: "PlusJakartaSans_600SemiBold" },

  loader: { flex: 1, alignItems: "center", justifyContent: "center" },

  emptyState: { marginHorizontal: 20, paddingVertical: 40, alignItems: "center" },
  emptyText: { fontSize: 14, fontFamily: "PlusJakartaSans_500Medium", color: "#525261" },

  // Row — mirrors YetToPayList exactly; marginHorizontal here (not ScrollView padding)
  // so the card edges align precisely with header & filter tabs at 16px from screen edge
  row: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  rowWrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#c8cbd4",
  },
  rowSelected: { backgroundColor: "#eef2ff" },

  rowInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 26,
    paddingRight: 11,
    paddingVertical: 16,
  },

  // Radio (select mode)
  radio: { width: 22, height: 22, borderRadius: 11, marginRight: 12, alignItems: "center", justifyContent: "center" },
  radioOn: { backgroundColor: "#4f46e5" },
  radioOff: { borderWidth: 2, borderColor: "#c5c5d0", backgroundColor: "transparent" },
  radioCheck: { color: "#ffffff", fontSize: 12, fontFamily: "PlusJakartaSans_600SemiBold", lineHeight: 14 },

  // Left column — reduced to 136px to give rangeBadge more room
  rowLeft: { width: 136 },
  flatNumRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 6 },
  flatNumber: { fontSize: 14, fontFamily: "PlusJakartaSans_600SemiBold", color: "#111118", flexShrink: 1 },
  ownerName: { fontSize: 12, fontFamily: "PlusJakartaSans_500Medium", color: "#525261" },

  // Center — always flex:1 so right column stays pinned regardless of badge presence
  durationCol: {
    flex: 1,
    alignItems: "center",
  },
  durationBadge: {
    backgroundColor: "#f0f2f6",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  durationText: { fontSize: 12, fontFamily: "PlusJakartaSans_600SemiBold", color: "#525261" },

  // Right column — widened to 110px so rangeBadge stays single-line
  rowRight: { alignItems: "center", gap: 6, width: 110 },
  dueAmount: { fontSize: 14, fontFamily: "PlusJakartaSans_600SemiBold", color: "#dc2626" },
  rangeBadge: {
    backgroundColor: "#ffe2e2",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  rangeText: { fontSize: 12, fontFamily: "PlusJakartaSans_500Medium", color: "#dc2626" },
  paidBadge: {
    backgroundColor: "#dcfce7",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  paidText: { fontSize: 12, fontFamily: "PlusJakartaSans_500Medium", color: "#16a34a" },

  // Chevron — tightened left gap to give rowRight more breathing room
  chevronBtn: { paddingRight: 14, paddingLeft: 0 },

  // Bottom bar
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 30,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#dadada",
    alignItems: "center",
  },

  // Misc income — purple text button
  miscBtn: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#4f46e5",
  },

  // Bulk pay button (select mode)
  bulkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#4F46E5",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: "100%",
  },
  bulkBtnDisabled: { backgroundColor: "#e5e7eb" },
  bulkBtnText: { fontSize: 14, fontFamily: "PlusJakartaSans_600SemiBold", color: "#ffffff" },
  amountPill: {
    backgroundColor: "#16a34a",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  amountPillText: { fontSize: 12, fontFamily: "PlusJakartaSans_500Medium", color: "#ffffff" },

  // Reset-to-due dialog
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
    color: "#111118",
    marginBottom: 8,
  },
  dialogBody: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
    lineHeight: 20,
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
    borderColor: "#e5e7eb",
    alignItems: "center",
  },
  dialogCancelText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  dialogResetBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "#dc2626",
    alignItems: "center",
  },
  dialogResetText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#ffffff",
  },

  // MiscDetailScreen
  detailContainer: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  navLabel: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#4f46e5",
  },
  detailHeader: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  detailIconWrap: {
    marginBottom: 12,
  },
  detailTitle: {
    fontSize: 26,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
    letterSpacing: -0.5,
  },
  detailMonth: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
    marginTop: 2,
  },
  detailCard: {
    marginHorizontal: 16,
    backgroundColor: "#f0f2f6",
    borderRadius: 14,
    padding: 18,
  },
  detailFieldLabel: {
    fontSize: 11,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#525261",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  detailFieldValue: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#111118",
    marginBottom: 4,
  },
  detailDivider: {
    height: 1,
    backgroundColor: "#dadada",
    marginVertical: 14,
  },
  detailInput: {
    borderWidth: 1,
    borderColor: "#dadada",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#111118",
    backgroundColor: "#ffffff",
    marginBottom: 14,
  },
  detailActionBtn: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 4,
  },
  detailActionBtnText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_600SemiBold",
  },

  miscDetailStatusRow: {
    flexDirection: "column",
    paddingHorizontal: 20,
    marginBottom: 28,
  },
  miscDetailDescription: {
    flex: 1,
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#111118",
  },
  miscDetailAmount: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
  },
  miscEditBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    alignSelf: "flex-start",
    marginTop: 16,
  },
  miscEditBtnText: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#ffffff",
  },

  // Edit bottom sheet
  miscSheetKAV: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  miscSheetBackdrop: {
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  miscSheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingBottom: 40,
    paddingTop: 12,
  },
  miscSheetHandle: {
    width: 36,
    height: 4,
    backgroundColor: "#e5e7eb",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  miscSheetTitle: {
    fontSize: 16,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
    marginBottom: 20,
  },
  miscSheetLabel: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#525261",
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  miscSheetInput: {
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
  miscSheetSaveBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  miscSheetSaveBtnText: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#ffffff",
  },
});
