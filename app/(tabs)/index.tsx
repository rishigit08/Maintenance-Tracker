import { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Animated,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import {
  getCurrentMonth,
  getFirstDayOfMonth,
  getLastDayOfMonth,
} from "@/lib/formatters";
import { Flat, Payment, Expense, BalanceLog, MiscIncome } from "@/types";
import BalanceCard from "@/components/home/BalanceCard";
import StatsGrid from "@/components/home/StatsGrid";
import YetToPayList from "@/components/home/YetToPayList";
import SummaryBottomSheet from "@/components/SummaryBottomSheet";
import MonthPicker from "@/components/MonthPicker";
import Loader from "@/components/Loader";
import { ChevronDownIcon } from "@/components/icons/AppIcons";
import { useFocusEffect } from "expo-router";

// Scroll distance over which the purple strip fully fades (Figma purple height = 210px)
const FADE_DISTANCE = 90;

export default function HomeScreen() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summaryVisible, setSummaryVisible] = useState(false);

  const [balance, setBalance] = useState<BalanceLog | null>(null);
  const [allFlats, setAllFlats] = useState<Flat[]>([]);
  const [currentMonthPayments, setCurrentMonthPayments] = useState<Payment[]>([]);
  const [allPayments, setAllPayments] = useState<Payment[]>([]);
  const [expensesTotal, setExpensesTotal] = useState(0);
  const [incomeTotal, setIncomeTotal] = useState(0);

  // ── Scroll-driven animation ───────────────────────────────────────────────
  const scrollY = useRef(new Animated.Value(0)).current;

  // Purple strip: opacity 1 → 0
  const purpleOpacity = scrollY.interpolate({
    inputRange: [0, FADE_DISTANCE],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  // Header background: transparent → white
  const headerBg = scrollY.interpolate({
    inputRange: [0, FADE_DISTANCE],
    outputRange: ["rgba(255,255,255,0)", "rgba(255,255,255,1)"],
    extrapolate: "clamp",
  });

  // Month label: #ededed → #525261
  const monthColor = scrollY.interpolate({
    inputRange: [0, FADE_DISTANCE],
    outputRange: ["#ededed", "#525261"],
    extrapolate: "clamp",
  });

  // Building name: white → #111118
  const titleColor = scrollY.interpolate({
    inputRange: [0, FADE_DISTANCE],
    outputRange: ["#ffffff", "#111118"],
    extrapolate: "clamp",
  });

  // Summary icon: white icon fades out, dark icon fades in
  const iconWhiteOpacity = scrollY.interpolate({
    inputRange: [0, FADE_DISTANCE],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });
  const iconDarkOpacity = scrollY.interpolate({
    inputRange: [0, FADE_DISTANCE],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  // useNativeDriver: false — required for color / backgroundColor interpolation
  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: false }
  );

  // ── Data ──────────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    const firstDay = getFirstDayOfMonth(selectedMonth);
    const lastDay = getLastDayOfMonth(selectedMonth);

    const [
      balanceRes,
      flatsRes,
      currentPaymentsRes,
      receivedPaymentsRes,
      miscIncomeRes,
      allPaymentsRes,
      expensesRes,
    ] = await Promise.all([
      supabase
        .from("balance_log")
        .select("*")
        .eq("month", selectedMonth)
        .maybeSingle(),
      supabase.from("flats").select("*").eq("is_active", true),
      // Coverage-basis: dues paid for this month → drives paid / pending
      supabase.from("payments").select("*").eq("month", selectedMonth),
      // Cash-basis: money actually received this month (by date) → drives income stat
      supabase.from("payments").select("amount").gte("date", firstDay).lte("date", lastDay),
      // Misc income for the month
      supabase.from("custom_income").select("amount").eq("month", selectedMonth),
      supabase.from("payments").select("*"),
      supabase
        .from("expenses")
        .select("amount")
        .gte("date", firstDay)
        .lte("date", lastDay),
    ]);

    setBalance(balanceRes.data ?? null);
    setAllFlats((flatsRes.data as Flat[]) ?? []);
    setCurrentMonthPayments((currentPaymentsRes.data as Payment[]) ?? []);
    setAllPayments((allPaymentsRes.data as Payment[]) ?? []);

    const received = ((receivedPaymentsRes.data as { amount: number }[]) ?? []).reduce(
      (sum, p) => sum + p.amount,
      0
    );
    const miscTotal = ((miscIncomeRes.data as { amount: number }[]) ?? []).reduce(
      (sum, m) => sum + m.amount,
      0
    );
    setIncomeTotal(received + miscTotal);

    const total = ((expensesRes.data as Expense[]) ?? []).reduce(
      (sum, e) => sum + e.amount,
      0
    );
    setExpensesTotal(total);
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
    }, [])
  );

  const income = incomeTotal;
  const paidCount = new Set(currentMonthPayments.map((p) => p.flat_id)).size;
  const pendingCount = Math.max(0, allFlats.length - paidCount);

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <StatusBar style="light" />

      {/* Fixed purple strip — fades out as user scrolls */}
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 210,
          backgroundColor: "#4F46E5",
          opacity: purpleOpacity,
        }}
      />

      {/* Skip top SafeArea — 52px top padding is set explicitly (matches Figma pt-52) */}
      <SafeAreaView
        edges={["bottom", "left", "right"]}
        style={{ flex: 1, backgroundColor: "transparent" }}
      >
        {/* Sticky header — Figma: px:20 py:12, paddingTop:52 for status bar */}
        <Animated.View
          style={{
            backgroundColor: headerBg,
            paddingTop: 52,
            paddingBottom: 12,
            paddingHorizontal: 20,
            flexDirection: "row",
            alignItems: "flex-end",
          }}
        >
          {/* Left — month (tappable) + society name */}
          <View style={{ flex: 1 }}>
            <TouchableOpacity
              onPress={() => setMonthPickerVisible(true)}
              activeOpacity={0.7}
              style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" }}
            >
              <Animated.Text
                style={{
                  color: monthColor,
                  fontSize: 13,
                  fontFamily: "PlusJakartaSans_500Medium",
                }}
              >
                {selectedMonth}
              </Animated.Text>
              {/* Chevron crossfades light→dark on scroll to match the month text */}
              <View style={{ width: 16, height: 16, marginTop: 1 }}>
                <Animated.View style={{ position: "absolute", opacity: iconWhiteOpacity }}>
                  <ChevronDownIcon size={16} color="#ededed" />
                </Animated.View>
                <Animated.View style={{ position: "absolute", opacity: iconDarkOpacity }}>
                  <ChevronDownIcon size={16} color="#525261" />
                </Animated.View>
              </View>
            </TouchableOpacity>
            <Animated.Text
              style={{
                color: titleColor,
                fontSize: 16,
                fontFamily: "PlusJakartaSans_600SemiBold",
                letterSpacing: -0.32,
                marginTop: 2,
              }}
            >
              AR-3 & 2 Aster Royal
            </Animated.Text>
          </View>

          {/* Right — Summary button (animated dual-icon) */}
          <TouchableOpacity
            onPress={() => setSummaryVisible(true)}
            activeOpacity={0.7}
            style={{
              padding: 8,
              marginBottom: -2,
            }}
          >
            <View style={{ width: 24, height: 24 }}>
              <Animated.View style={{ position: "absolute", opacity: iconWhiteOpacity }}>
                <Ionicons name="document-text-outline" size={24} color="#ffffff" />
              </Animated.View>
              <Animated.View style={{ position: "absolute", opacity: iconDarkOpacity }}>
                <Ionicons name="document-text-outline" size={24} color="#525261" />
              </Animated.View>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Loader />
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#ffffff"
                colors={["#4F46E5"]}
              />
            }
            contentContainerStyle={{
              paddingTop: 20,       // Figma root gap:20 between header section and Balance Card
              paddingHorizontal: 20,
              paddingBottom: 32,
            }}
          >
            <BalanceCard balance={balance} />
            <StatsGrid
              income={income}
              expenses={expensesTotal}
              paid={paidCount}
              pending={pendingCount}
            />
            <YetToPayList
              flats={allFlats}
              allPayments={allPayments}
              currentMonthPayments={currentMonthPayments}
              month={selectedMonth}
            />
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Summary bottom sheet */}
      <SummaryBottomSheet
        visible={summaryVisible}
        onClose={() => setSummaryVisible(false)}
      />

      <MonthPicker
        visible={monthPickerVisible}
        selectedMonth={selectedMonth}
        onSelect={setSelectedMonth}
        onClose={() => setMonthPickerVisible(false)}
      />

    </View>
  );
}
