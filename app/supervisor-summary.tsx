import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { ArrowBackIcon, CalendarIcon } from "@/components/icons/AppIcons";
import DatePickerModal from "@/components/DatePickerModal";
import Loader from "@/components/Loader";
import { supabase } from "@/lib/supabase";
import {
  formatRupees,
} from "@/lib/formatters";
import { getSupervisorTemplate, fillTemplate, TemplateVars } from "@/lib/templates";
import { Flat, Payment, Expense } from "@/types";

const MONTHS_SHORT = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec",
];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toMonthLabel(d: Date): string {
  return `${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

function todayLabel(d: Date): string {
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

function plain(n: number): string {
  return Math.round(n).toString();
}

function formatDateChip(d: Date): string {
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export default function SupervisorSummaryScreen() {
  const today = new Date();
  const defaultStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [startDate, setStartDate] = useState<Date>(defaultStart);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = useCallback(async (from: Date) => {
    setLoading(true);
    try {
      const fromStr = toIsoDate(from);
      const toStr = toIsoDate(today);
      const month = toMonthLabel(from);

      const [
        balanceRes,
        flatsRes,
        paymentsRes,
        miscRes,
        transfersRes,
        expensesRes,
        template,
      ] = await Promise.all([
        // Authoritative current online balance (kept in sync by syncBalance)
        supabase.from("balance_log").select("online_amount").eq("month", month).maybeSingle(),
        supabase.from("flats").select("*").eq("is_active", true),
        // Online (UPI) transactions from the chosen date through today
        supabase.from("payments").select("*").eq("payment_mode", "upi").gte("date", fromStr).lte("date", toStr),
        supabase.from("custom_income").select("*").eq("payment_mode", "upi").gte("date", fromStr).lte("date", toStr),
        supabase.from("balance_transfers").select("*").gte("date", fromStr).lte("date", toStr),
        supabase.from("expenses").select("*").eq("payment_mode", "upi").gte("date", fromStr).lte("date", toStr),
        getSupervisorTemplate(),
      ]);

      const allFlats: Flat[] = (flatsRes.data as Flat[]) ?? [];
      const payments: Payment[] = (paymentsRes.data as Payment[]) ?? [];
      const misc: any[] = (miscRes.data as any[]) ?? [];
      const transfers: any[] = transfersRes.error ? [] : ((transfersRes.data as any[]) ?? []);
      const expenses: Expense[] = (expensesRes.data as Expense[]) ?? [];

      const flatMap: Record<string, string> = {};
      allFlats.forEach(f => { flatMap[f.id] = f.flat_number; });

      // ── Online income for the window (payments + misc income + cash→online transfers)
      const paymentLines = payments.map(p => `+ ${plain(p.amount)} (${flatMap[p.flat_id] ?? p.flat_id})`);
      const miscLines    = misc.map(m => `+ ${plain(m.amount)} (${m.description})`);
      const transferLines = transfers.map(t => `+ ${plain(t.amount)} (cash → online)`);
      const allIncomeLines = [...paymentLines, ...miscLines, ...transferLines];

      const incomeItemsTotal =
        payments.reduce((s, p) => s + p.amount, 0) +
        misc.reduce((s, m) => s + m.amount, 0) +
        transfers.reduce((s, t) => s + t.amount, 0);

      const incomeLines = allIncomeLines.length > 0
        ? allIncomeLines.join("\n")
        : "(no payments recorded)";

      // ── Online expenses for the window
      const supExpenseTotal = expenses.reduce((s, e) => s + e.amount, 0);
      const expenseLines = expenses.length > 0
        ? expenses.map(e => `${e.description}: ${plain(e.amount)}`).join("\n")
        : "(no expenses recorded)";

      // Anchor on the authoritative current online balance; derive the opening
      // balance (as of the day before the chosen date) by reversing the window's net.
      const currentOnline: number = balanceRes.data?.online_amount ?? 0;
      const openingOnline: number = currentOnline - incomeItemsTotal + supExpenseTotal;
      const incomeTotal = openingOnline + incomeItemsTotal; // == currentOnline + supExpenseTotal

      const paidCount = new Set(payments.map(p => p.flat_id)).size;
      const pendingCount = Math.max(0, allFlats.length - paidCount);
      const vars: TemplateVars = {
        month,
        today: todayLabel(today),

        total_income:    formatRupees(incomeItemsTotal),
        total_expenses:  formatRupees(supExpenseTotal),
        opening_balance: formatRupees(openingOnline),
        closing_balance: formatRupees(currentOnline),
        total_funds:     formatRupees(incomeTotal),
        online_amount:   formatRupees(currentOnline),
        cash_amount:     "0",
        paid_flats:      `${paidCount}`,
        pending_flats:   `${pendingCount}`,
        expense_lines:   "",

        opening_online:           plain(openingOnline),
        supervisor_income_lines:  incomeLines,
        supervisor_income_total:  plain(incomeTotal),
        supervisor_expense_lines: expenseLines,
        supervisor_expense_total: plain(supExpenseTotal),
        closing_online:           plain(currentOnline),
      };

      setSummary(fillTemplate(template, vars));
    } catch {
      setSummary("Failed to generate summary. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { generate(startDate); }, [startDate]);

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
              Supervisor Summary
            </Text>
          </TouchableOpacity>

        </View>

        {/* Date selector */}
        <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 }}>
          <TouchableOpacity
            onPress={() => setPickerVisible(true)}
            activeOpacity={0.7}
            style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
          >
            <CalendarIcon size={16} color="#525261" />
            <Text style={{ fontSize: 13, fontFamily: "PlusJakartaSans_500Medium", color: "#525261" }}>
              {formatDateChip(startDate)}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Loader />
          <Text style={{ color: "#525261", fontSize: 14, fontFamily: "PlusJakartaSans_500Medium", marginTop: 12 }}>
            Generating summary…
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
              Only supervisor-collected transactions are included.{"\n"}
              Tap Copy to copy the message.
            </Text>

            <TouchableOpacity
              onPress={() => generate(startDate)}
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

      <DatePickerModal
        visible={pickerVisible}
        value={startDate}
        maxDate={today}
        onConfirm={date => { setStartDate(date); setPickerVisible(false); }}
        onCancel={() => setPickerVisible(false)}
      />
    </View>
  );
}
