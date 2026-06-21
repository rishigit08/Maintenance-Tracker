import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { supabase } from "@/lib/supabase";
import {
  getCurrentMonth,
  getFirstDayOfMonth,
  getLastDayOfMonth,
  formatRupees,
} from "@/lib/formatters";
import {
  HomeIcon,
  IncomeIcon,
  LogIcon,
  ChevronDownIcon,
  SyncAltIcon,
  ShieldPersonIcon,
  CleaningServicesIcon,
  EngineeringIcon,
  BoltIcon,
  WaterEcIcon,
  ReceiptIcon,
} from "@/components/icons/AppIcons";

const EXPENSE_ICON_MAP = [
  { keyword: "security salary",    Icon: ShieldPersonIcon    },
  { keyword: "housekeeping salary",Icon: CleaningServicesIcon },
  { keyword: "supervisor salary",  Icon: EngineeringIcon     },
  { keyword: "building eb bill",   Icon: BoltIcon            },
  { keyword: "sumpwell eb bill",   Icon: WaterEcIcon         },
];

function getExpenseIcon(description: string) {
  const lower = description.toLowerCase();
  const match = EXPENSE_ICON_MAP.find((m) => lower.includes(m.keyword));
  return match ? match.Icon : ReceiptIcon;
}
import MonthPicker from "@/components/MonthPicker";
import Loader from "@/components/Loader";
import { useFocusEffect } from "expo-router";

const nativeDriver = Platform.OS !== "web";

function AnimatedRow({ index, animKey, children }: { index: number; animKey: number; children: React.ReactNode }) {
  const translateY = useRef(new Animated.Value(28)).current;
  const opacity = useRef(new Animated.Value(0)).current;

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

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

type EntryType = "payment" | "expense" | "misc_income" | "transfer";

interface UnifiedEntry {
  id: string;
  date: string;
  type: EntryType;
  title: string;     // flat_number for payments; description for expense / misc
  ownerName: string; // owner_name for payments; "" for expense / misc
  amount: number;    // signed: + income, − expense
  paymentMode: "upi" | "cash";
  runningOnline: number;
  runningCash: number;
}

interface DateGroup {
  dateKey: string;
  label: string;
  entries: UnifiedEntry[];
}

function getPreviousMonth(month: string): string {
  const [mon, year] = month.split(" ");
  const idx = MONTHS_SHORT.indexOf(mon);
  if (idx === 0) return `${MONTHS_SHORT[11]} ${parseInt(year) - 1}`;
  return `${MONTHS_SHORT[idx - 1]} ${year}`;
}

function getDateLabel(dateStr: string, todayStr: string): string {
  const parts = dateStr.split("-");
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  const monName = MONTHS_SHORT[month - 1];
  if (dateStr === todayStr) return `TODAY — ${day} ${monName}`;
  return `${day} ${monName}`;
}

// ─── Card ─────────────────────────────────────────────────────────────────────

function EntryCard({ entry }: { entry: UnifiedEntry }) {
  const isTransfer = entry.type === "transfer";
  const isIncome = entry.amount > 0;
  const amountColor = isTransfer ? "#525261" : isIncome ? "#16a34a" : "#dc2626";
  const amountPrefix = isTransfer ? "" : isIncome ? "+" : "−";
  const modeLabel = isTransfer
    ? "Cash → Online"
    : entry.paymentMode === "upi"
    ? "Online"
    : "Cash";

  const onlineAffected = isTransfer || entry.paymentMode === "upi";
  const cashAffected   = isTransfer || entry.paymentMode === "cash";

  const IconComp =
    entry.type === "payment"
      ? HomeIcon
      : entry.type === "expense"
      ? getExpenseIcon(entry.title)
      : entry.type === "transfer"
      ? SyncAltIcon
      : IncomeIcon;

  const iconColor = "#111118";

  return (
    <View style={styles.card}>
      {/* Row: left (icon + title/owner) ←→ right (amount + mode) */}
      <View style={styles.cardTop}>
        <View style={styles.cardLeft}>
          {/* Icon + title inline — same pattern as income screen */}
          <View style={styles.iconTitleRow}>
            <IconComp color={iconColor} size={20} />
            <Text style={styles.cardTitle} numberOfLines={2}>
              {entry.title}
            </Text>
          </View>
          {/* Owner name below (payments only) */}
          {entry.type === "payment" && entry.ownerName ? (
            <Text style={styles.ownerName} numberOfLines={1}>
              {entry.ownerName}
            </Text>
          ) : null}
        </View>

        {/* Amount + mode — right-aligned */}
        <View style={styles.cardRight}>
          <Text style={[styles.cardAmount, { color: amountColor }]}>
            {amountPrefix}{formatRupees(Math.abs(entry.amount))}
          </Text>
          <Text style={styles.modeLabel}>{modeLabel}</Text>
        </View>
      </View>

      <View style={styles.cardDivider} />

      <View style={styles.balanceRow}>
        <View style={styles.balanceCol}>
          <Text style={styles.balanceLabel}>
            Online balance{onlineAffected ? " *" : ""}
          </Text>
          <Text style={styles.balanceValue}>
            {formatRupees(entry.runningOnline)}
          </Text>
        </View>
        <View style={styles.balanceCol}>
          <Text style={styles.balanceLabel}>
            Cash in hand{cashAffected ? " *" : ""}
          </Text>
          <Text style={styles.balanceValue}>
            {formatRupees(entry.runningCash)}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function LogScreen() {
  const currentMonth = getCurrentMonth();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateGroups, setDateGroups] = useState<DateGroup[]>([]);
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [animKey, setAnimKey] = useState(0);

  const fetchData = useCallback(async () => {
    const firstDay = getFirstDayOfMonth(selectedMonth);
    const lastDay = getLastDayOfMonth(selectedMonth);
    const prevMonth = getPreviousMonth(selectedMonth);

    const [prevBalRes, paymentsRes, expensesRes, miscRes, transfersRes] = await Promise.all([
      supabase
        .from("balance_log")
        .select("online_amount, cash_amount")
        .eq("month", prevMonth)
        .maybeSingle(),
      supabase
        .from("payments")
        .select("*, flat:flats(flat_number, owner_name)")
        .gte("date", firstDay)
        .lte("date", lastDay)
        .order("date", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("expenses")
        .select("*")
        .gte("date", firstDay)
        .lte("date", lastDay)
        .order("date", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("custom_income")
        .select("*")
        .gte("date", firstDay)
        .lte("date", lastDay)
        .order("date", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("balance_transfers")
        .select("*")
        .gte("date", firstDay)
        .lte("date", lastDay)
        .order("date", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

    let runOnline: number = (prevBalRes.data as any)?.online_amount ?? 0;
    let runCash: number = (prevBalRes.data as any)?.cash_amount ?? 0;

    type RawItem = { date: string; createdAt: string; type: EntryType; raw: any };
    const raw: RawItem[] = [
      ...(paymentsRes.data ?? []).map((p: any) => ({
        date: p.date as string,
        createdAt: (p.created_at ?? p.date) as string,
        type: "payment" as const,
        raw: p,
      })),
      ...(expensesRes.data ?? []).map((e: any) => ({
        date: e.date as string,
        createdAt: (e.created_at ?? e.date) as string,
        type: "expense" as const,
        raw: e,
      })),
      ...((miscRes.error ? [] : miscRes.data ?? []) as any[]).map((m: any) => ({
        date: m.date as string,
        createdAt: (m.created_at ?? m.date) as string,
        type: "misc_income" as const,
        raw: m,
      })),
      ...((transfersRes.error ? [] : transfersRes.data ?? []) as any[]).map((t: any) => ({
        date: t.date as string,
        createdAt: (t.created_at ?? t.date) as string,
        type: "transfer" as const,
        raw: t,
      })),
    ];

    // Ascending by date, then by created_at — running balances must accumulate
    // oldest → newest. Display order is reversed per day further below.
    raw.sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
      return 0;
    });

    // Collapse a multi-month due payment into one entry: paying several months
    // for a flat in a single action inserts one row per month, all sharing the
    // same flat_id + created_at + payment_mode. They are adjacent after the sort.
    const mergedRaw: RawItem[] = [];
    for (const item of raw) {
      const prev = mergedRaw[mergedRaw.length - 1];
      if (
        item.type === "payment" &&
        prev &&
        prev.type === "payment" &&
        prev.raw.flat_id === item.raw.flat_id &&
        prev.createdAt === item.createdAt &&
        prev.raw.payment_mode === item.raw.payment_mode
      ) {
        prev.raw = { ...prev.raw, amount: prev.raw.amount + item.raw.amount };
        continue;
      }
      mergedRaw.push(item.type === "payment" ? { ...item, raw: { ...item.raw } } : item);
    }

    const processed: UnifiedEntry[] = mergedRaw.map(({ type, raw: r }) => {
      let title = "";
      let ownerName = "";
      let amount = 0;
      const paymentMode: "upi" | "cash" = r.payment_mode;

      if (type === "payment") {
        const f = r.flat;
        title = f ? f.flat_number : `#${String(r.flat_id).slice(0, 6)}`;
        ownerName = f ? f.owner_name : "";
        amount = r.amount;
        if (r.payment_mode === "upi") runOnline += r.amount;
        else runCash += r.amount;
      } else if (type === "expense") {
        title = r.description || r.category;
        amount = -r.amount;
        if (r.payment_mode === "upi") runOnline -= r.amount;
        else runCash -= r.amount;
      } else if (type === "transfer") {
        title = "Balance transfer";
        amount = r.amount;
        runOnline += r.amount;
        runCash -= r.amount;
      } else {
        title = r.description;
        amount = r.amount;
        if (r.payment_mode === "upi") runOnline += r.amount;
        else runCash += r.amount;
      }

      return {
        id: r.id,
        date: r.date,
        type,
        title,
        ownerName,
        amount,
        paymentMode,
        runningOnline: runOnline,
        runningCash: runCash,
      };
    });

    const today = new Date().toISOString().split("T")[0];
    const groupMap = new Map<string, UnifiedEntry[]>();
    for (const entry of processed) {
      if (!groupMap.has(entry.date)) groupMap.set(entry.date, []);
      // Unshift so the latest entry of the day sits first (processed is
      // chronological; each card keeps its own running balance).
      groupMap.get(entry.date)!.unshift(entry);
    }

    const groups: DateGroup[] = Array.from(groupMap.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([dateKey, entries]) => ({
        dateKey,
        label: getDateLabel(dateKey, today),
        entries,
      }));

    setDateGroups(groups);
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

  useEffect(() => {
    load();
  }, [load]);

  // Reset to the current month and re-trigger animation whenever the tab regains focus.
  useFocusEffect(
    useCallback(() => {
      setSelectedMonth(getCurrentMonth());
      setAnimKey((k) => k + 1);
    }, [])
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["left", "right", "bottom"]} style={{ flex: 1 }}>
        {/* Header — plain text only */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Activity log</Text>
          <TouchableOpacity
            style={styles.monthFilter}
            onPress={() => setMonthPickerVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.monthFilterText}>{selectedMonth}</Text>
            <ChevronDownIcon size={16} color="#525261" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <Loader />
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={["#4f46e5"]}
                tintColor="#4f46e5"
              />
            }
            contentContainerStyle={styles.scrollContent}
          >
            {dateGroups.length === 0 ? (
              <View style={styles.emptyWrap}>
                <LogIcon color="#d1d5db" size={44} />
                <Text style={styles.emptyText}>
                  No activity in {selectedMonth}
                </Text>
              </View>
            ) : (
              (() => {
                let cardIndex = 0;
                return dateGroups.map((group) => (
                  <View key={group.dateKey} style={styles.dateSection}>
                    <Text style={styles.dateSectionLabel}>{group.label}</Text>
                    {group.entries.map((entry) => {
                      const idx = cardIndex++;
                      return (
                        <AnimatedRow key={entry.id} index={idx} animKey={animKey}>
                          <EntryCard entry={entry} />
                        </AnimatedRow>
                      );
                    })}
                  </View>
                ));
              })()
            )}
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Month Picker */}
      <MonthPicker
        visible={monthPickerVisible}
        selectedMonth={selectedMonth}
        onSelect={setSelectedMonth}
        onClose={() => setMonthPickerVisible(false)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f5",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
    letterSpacing: -0.3,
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
  // Body
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
  },
  dateSection: {
    marginBottom: 24,
  },
  dateSectionLabel: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#525261",
    letterSpacing: -0.24,
    marginBottom: 12,
  },
  // Card
  card: {
    backgroundColor: "#f0f2f6",
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  cardLeft: {
    flex: 1,
    gap: 5,
  },
  iconTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
  },
  ownerName: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  cardRight: {
    alignItems: "flex-end",
    gap: 4,
    flexShrink: 0,
  },
  cardAmount: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  modeLabel: {
    fontSize: 11,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  cardDivider: {
    height: 0.5,
    backgroundColor: "#cfd0d9",
    marginVertical: 12,
  },
  balanceRow: {
    flexDirection: "row",
    gap: 24,
  },
  balanceCol: {
    gap: 3,
  },
  balanceLabel: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  balanceValue: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
  },
  // Empty
  emptyWrap: {
    alignItems: "center",
    paddingTop: 80,
    gap: 14,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#9ca3af",
  },
});
