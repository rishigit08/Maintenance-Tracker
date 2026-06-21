import { useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowBackIcon } from "@/components/icons/AppIcons";
import { formatRupees, getMonthRange, getMonthRangeLabel, dateToMonth } from "@/lib/formatters";
import { syncBalanceForward } from "@/lib/balance";

const MONTH_ABBR = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function formatExactDate(dateStr: string): string {
  const [, m, d] = dateStr.split("-");
  return `${parseInt(d)} ${MONTH_ABBR[parseInt(m) - 1]}`;
}
import { BUILDING_START_MONTH } from "@/lib/constants";
import { Flat, Payment } from "@/types";
import { supabase } from "@/lib/supabase";
import EditFlatSheet from "@/components/income/EditFlatSheet";

export interface FlatDetailData {
  flat: Flat;
  overdueMonths: string[];
  totalDue: number;
  isPaidThisMonth: boolean;
}

interface Props {
  data: FlatDetailData | null;
  allPayments: Payment[];
  currentMonth: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

export default function FlatDetailModal({
  data,
  allPayments,
  currentMonth,
  onClose,
  onRefresh,
}: Props) {
  const [recordingMonth, setRecordingMonth] = useState<string | null>(null);
  const [editingFlat, setEditingFlat] = useState<Flat | null>(null);
  // Local copy of the flat so edits reflect immediately without closing the modal
  const [localFlat, setLocalFlat] = useState<Flat | null>(null);

  if (!data) return null;

  const flat = localFlat ?? data.flat;
  const { overdueMonths, totalDue, isPaidThisMonth } = data;

  const flatPayments = allPayments.filter((p) => p.flat_id === flat.id);
  const paidMonths = new Map(flatPayments.map((p) => [p.month, p]));

  // Extend the range end past the current month if there are advance payments
  // (e.g. paid through Sep 2026) so future-dated records still appear.
  const monthValue = (m: string) => {
    const [mon, year] = m.split(" ");
    return parseInt(year) * 12 + MONTH_ABBR.indexOf(mon);
  };
  const endMonth = flatPayments.reduce(
    (latest, p) => (monthValue(p.month) > monthValue(latest) ? p.month : latest),
    currentMonth
  );

  const allMonths = getMonthRange(BUILDING_START_MONTH, endMonth).reverse();

  const overdueLabel =
    overdueMonths.length > 0
      ? `${overdueMonths.length} month${overdueMonths.length !== 1 ? "s" : ""} due · ${getMonthRangeLabel(overdueMonths)}`
      : "All paid";

  const recordPayment = async (month: string, mode: "upi" | "cash") => {
    const today = new Date().toISOString().split("T")[0];
    await supabase.from("payments").insert({
      flat_id: flat.id,
      amount: flat.monthly_amount,
      month,
      payment_mode: mode,
      collected_by: "supervisor",
      date: today,
    });
    // Cash-basis: recognise the money in the month it was received (today),
    // regardless of which month's due it covers.
    await syncBalanceForward(dateToMonth(today));
    await onRefresh();
    setRecordingMonth(null);
  };

  const promptRecord = (month: string) => {
    Alert.alert(
      `Record ${month}`,
      `Log payment of ${formatRupees(flat.monthly_amount)} for ${flat.flat_number}`,
      [
        { text: "UPI", onPress: () => recordPayment(month, "upi") },
        { text: "Cash", onPress: () => recordPayment(month, "cash") },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        {/* Nav header */}
        <TouchableOpacity style={styles.navRow} onPress={onClose} activeOpacity={0.7}>
          <ArrowBackIcon size={20} color="#4f46e5" />
          <Text style={styles.navLabel}>Income</Text>
        </TouchableOpacity>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.flatNumber}>{flat.flat_number}</Text>
              <Text style={styles.ownerName}>{flat.owner_name}</Text>
              <Text style={styles.monthlyAmount}>
                {formatRupees(flat.monthly_amount)}{" "}
                <Text style={styles.monthlyAmountLabel}>/ month</Text>
              </Text>
            </View>
          </View>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: isPaidThisMonth ? "#dcfce7" : "#ffe2e2" },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: isPaidThisMonth ? "#16a34a" : "#dc2626" },
                ]}
              >
                {overdueLabel}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => setEditingFlat(flat)}
            >
              <Text style={styles.editBtnText}>Edit details</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionHeader}>PAYMENT HISTORY</Text>

          <View style={styles.historyList}>
            {allMonths.map((month, idx) => {
              const payment = paidMonths.get(month);
              const isLast = idx === allMonths.length - 1;
              return (
                <View
                  key={month}
                  style={[styles.historyRow, !isLast && styles.historyRowBorder]}
                >
                  <View style={styles.historyDot}>
                    {!payment && <View style={styles.redDot} />}
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyMonth}>{month}</Text>
                    {payment ? (
                      <Text style={styles.historyPaid}>
                        {payment.payment_mode === "upi" ? "Online" : "Cash"} ·{" "}
                        {formatRupees(payment.amount)}
                      </Text>
                    ) : (
                      <Text style={styles.historyUnpaid}>Not recorded</Text>
                    )}
                  </View>

                  {/* Right slot: exact date for paid, record button for unpaid */}
                  {payment ? (
                    <Text style={styles.historyDate}>
                      {formatExactDate(payment.date)}
                    </Text>
                  ) : (
                    <TouchableOpacity
                      onPress={() => promptRecord(month)}
                      hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
                    >
                      <Text style={styles.recordDash}>—</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>

      <EditFlatSheet
        flat={editingFlat}
        onClose={() => setEditingFlat(null)}
        onSaved={(updated) => {
          setLocalFlat(updated);
          setEditingFlat(null);
          onRefresh();
        }}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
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
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#4f46e5",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  flatNumber: {
    fontSize: 28,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
    letterSpacing: -0.5,
  },
  ownerName: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
    marginTop: 4,
  },
  monthlyAmount: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
    marginTop: 8,
  },
  monthlyAmountLabel: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 28,
    gap: 12,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusBadgeText: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
  },
  editBtn: {
    backgroundColor: "#4f46e5",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  editBtnText: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#ffffff",
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#525261",
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  historyList: {
    paddingHorizontal: 16,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
  },
  historyRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#dadada",
  },
  historyDot: {
    width: 16,
    alignItems: "center",
  },
  historyDate: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  redDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#dc2626",
  },
  historyMonth: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
  },
  historyPaid: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#16a34a",
    marginTop: 2,
  },
  historyUnpaid: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
    marginTop: 2,
  },
  recordDash: {
    fontSize: 18,
    color: "#dc2626",
    fontFamily: "PlusJakartaSans_500Medium",
  },
});
