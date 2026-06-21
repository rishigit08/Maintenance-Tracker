import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { ArrowBackIcon } from "@/components/icons/AppIcons";
import { ChevronDownIcon } from "@/components/icons/AppIcons";
import MonthPicker from "@/components/MonthPicker";
import Loader from "@/components/Loader";
import { supabase } from "@/lib/supabase";
import {
  getCurrentMonth,
  getPreviousMonth,
  getFirstDayOfMonth,
  getLastDayOfMonth,
  formatRupees,
} from "@/lib/formatters";
import { getBalanceTemplate, fillTemplate, TemplateVars } from "@/lib/templates";
import { Flat, Payment, Expense, BalanceLog } from "@/types";

const MONTHS_SHORT = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec",
];

export default function BalanceSheetScreen() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = useCallback(async (month: string) => {
    setLoading(true);
    try {
      const prevMonth = getPreviousMonth(month);
      const firstDay = getFirstDayOfMonth(month);
      const lastDay = getLastDayOfMonth(month);

      const d = new Date();
      const todayLabel = `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;

      const [balanceRes, prevBalanceRes, flatsRes, paymentsRes, coveredPaymentsRes, expensesRes, template] =
        await Promise.all([
          supabase.from("balance_log").select("*").eq("month", month).maybeSingle(),
          supabase.from("balance_log").select("closing_balance, online_amount, cash_amount").eq("month", prevMonth).maybeSingle(),
          supabase.from("flats").select("*").eq("is_active", true),
          // Income is cash-basis: payments received within this month (by date)
          supabase.from("payments").select("*").gte("date", firstDay).lte("date", lastDay),
          // Paid / pending is coverage-basis: flats whose dues for this month are paid
          supabase.from("payments").select("flat_id").eq("month", month),
          supabase.from("expenses").select("*").gte("date", firstDay).lte("date", lastDay),
          getBalanceTemplate(),
        ]);

      const balance: BalanceLog | null = balanceRes.data ?? null;
      const prevBalance = prevBalanceRes.data ?? null;
      const allFlats: Flat[] = (flatsRes.data as Flat[]) ?? [];
      const payments: Payment[] = (paymentsRes.data as Payment[]) ?? [];
      const coveredPayments = (coveredPaymentsRes.data as { flat_id: string }[]) ?? [];
      const expenses: Expense[] = (expensesRes.data as Expense[]) ?? [];

      const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
      const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
      const expenseLines = expenses.length > 0
        ? expenses.map(e => `${e.description}: ${formatRupees(e.amount)}`).join("\n")
        : "(no expenses recorded)";
      const paidCount = new Set(coveredPayments.map(p => p.flat_id)).size;
      const pendingCount = Math.max(0, allFlats.length - paidCount);

      const openingBalance = prevBalance?.closing_balance ?? balance?.opening_balance ?? 0;
      const onlineAmount = balance?.online_amount ?? 0;

      const vars: TemplateVars = {
        month,
        today: todayLabel,

        total_income:    formatRupees(totalIncome),
        total_expenses:  formatRupees(totalExpenses),
        opening_balance: formatRupees(openingBalance),
        closing_balance: formatRupees(openingBalance + totalIncome - totalExpenses),
        total_funds:     formatRupees(openingBalance + totalIncome),
        online_amount:   formatRupees(onlineAmount),
        cash_amount:     formatRupees(balance?.cash_amount ?? 0),
        paid_flats:      `${paidCount}`,
        pending_flats:   `${pendingCount}`,
        expense_lines:   expenseLines,

        opening_online:           `${Math.round(onlineAmount)}`,
        supervisor_income_lines:  "",
        supervisor_income_total:  "",
        supervisor_expense_lines: "",
        supervisor_expense_total: "",
        closing_online:           `${Math.round(onlineAmount)}`,
      };

      setSummary(fillTemplate(template, vars));
    } catch {
      setSummary("Failed to generate balance sheet. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { generate(selectedMonth); }, [selectedMonth]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)" as never);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <SafeAreaView edges={["top", "left", "right"]} style={{ backgroundColor: "#ffffff" }}>
        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.7}
            style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}
          >
            <ArrowBackIcon size={20} color="#4f46e5" />
            <Text style={{ fontSize: 15, fontFamily: "PlusJakartaSans_500Medium", color: "#4f46e5" }}>
              Balance Sheet
            </Text>
          </TouchableOpacity>
        </View>

        {/* Month selector row */}
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: 8,
          }}
        >
          <TouchableOpacity
            onPress={() => setMonthPickerVisible(true)}
            activeOpacity={0.7}
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <Text
              style={{
                fontSize: 13,
                fontFamily: "PlusJakartaSans_500Medium",
                color: "#525261",
              }}
            >
              {selectedMonth}
            </Text>
            <ChevronDownIcon size={14} color="#525261" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Loader />
          <Text style={{ color: "#525261", fontSize: 14, fontFamily: "PlusJakartaSans_500Medium", marginTop: 12 }}>
            Generating balance sheet…
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: 16,
                borderWidth: 0.5,
                borderColor: "#f0f0f0",
                padding: 20,
                marginBottom: 12,
              }}
            >
              <Text style={{ color: "#111118", fontSize: 14, fontFamily: "PlusJakartaSans_400Regular", lineHeight: 24 }}>
                {summary}
              </Text>
            </View>

            <Text style={{ color: "#525261", fontSize: 12, fontFamily: "PlusJakartaSans_500Medium", textAlign: "center", lineHeight: 18 }}>
              Opening balance from previous month.{"\n"}
              Edit the template to customise this message.
            </Text>

            <TouchableOpacity
              onPress={() => generate(selectedMonth)}
              activeOpacity={0.7}
              style={{ alignItems: "center", marginTop: 16 }}
            >
              <Text style={{ color: "#4F46E5", fontSize: 13, fontFamily: "PlusJakartaSans_600SemiBold" }}>
                ↻  Regenerate
              </Text>
            </TouchableOpacity>
          </ScrollView>

          <SafeAreaView edges={["bottom"]} style={{ backgroundColor: "#ffffff" }}>
            <View
              style={{
                paddingHorizontal: 16,
                paddingTop: 12,
                paddingBottom: 8,
                borderTopWidth: 1,
                borderTopColor: "#f3f4f5",
              }}
            >
              <TouchableOpacity
                onPress={handleCopy}
                activeOpacity={0.8}
                style={{
                  backgroundColor: copied ? "#16A34A" : "#4F46E5",
                  borderRadius: 16,
                  paddingVertical: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons
                  name={copied ? "checkmark-outline" : "copy-outline"}
                  size={20}
                  color="#ffffff"
                  style={{ marginRight: 8 }}
                />
                <Text style={{ color: "#ffffff", fontSize: 16, fontFamily: "PlusJakartaSans_600SemiBold" }}>
                  {copied ? "Copied!" : "Copy"}
                </Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </>
      )}

      <MonthPicker
        visible={monthPickerVisible}
        selectedMonth={selectedMonth}
        onSelect={month => { setSelectedMonth(month); setMonthPickerVisible(false); }}
        onClose={() => setMonthPickerVisible(false)}
      />
    </View>
  );
}
