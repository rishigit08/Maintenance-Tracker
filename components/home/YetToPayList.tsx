import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { HomeIcon, CheckCircleIcon } from "@/components/icons/AppIcons";
import { Flat, Payment } from "@/types";
import { formatRupees, getCurrentMonth, getMonthRange } from "@/lib/formatters";
import { BUILDING_START_MONTH } from "@/lib/constants";

interface OverdueFlatInfo {
  flat: Flat;
  overdueMonths: string[];
}

function getOverdueInfo(
  flat: Flat,
  allPayments: Payment[],
  currentMonth: string
): OverdueFlatInfo {
  const flatPayments = allPayments.filter((p) => p.flat_id === flat.id);
  const paidMonths = new Set(flatPayments.map((p) => p.month));
  const allMonths = getMonthRange(BUILDING_START_MONTH, currentMonth);
  const overdueMonths = allMonths.filter((m) => !paidMonths.has(m));
  return { flat, overdueMonths };
}

function getMonthRangeLabel(months: string[]): string {
  if (months.length === 0) return "";
  if (months.length === 1) return months[0].split(" ")[0];
  return `${months[0].split(" ")[0]}-${months[months.length - 1].split(" ")[0]}`;
}

interface RowProps {
  info: OverdueFlatInfo;
}

function FlatRow({ info }: RowProps) {
  const { flat, overdueMonths } = info;
  const count = overdueMonths.length;

  return (
    <View
      style={{
        backgroundColor: "#ffffff",
        borderRadius: 16,
        overflow: "hidden",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 16,
      }}
    >
      {/* Left: flat info */}
      <View style={{ width: 148 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 6 }}>
          <HomeIcon size={20} color="#111118" />
          <Text
            style={{
              color: "#111118",
              fontSize: 14,
              fontFamily: "PlusJakartaSans_600SemiBold",
            }}
          >
            {flat.flat_number}
          </Text>
        </View>
        <Text
          style={{
            color: "#525261",
            fontSize: 12,
            fontFamily: "PlusJakartaSans_500Medium",
          }}
        >
          {flat.owner_name}
        </Text>
      </View>

      {/* Center: flex:1 wrapper keeps badge centered regardless of right column content */}
      <View style={{ flex: 1, alignItems: "center" }}>
        <View
          style={{
            backgroundColor: "#f0f2f6",
            borderRadius: 999,
            paddingHorizontal: 8,
            paddingVertical: 2,
          }}
        >
          <Text
            style={{
              color: "#525261",
              fontSize: 12,
              fontFamily: "PlusJakartaSans_600SemiBold",
            }}
          >
            {count}m
          </Text>
        </View>
      </View>

      {/* Right: fixed width so center badge doesn't shift between rows */}
      <View style={{ alignItems: "center", gap: 6, width: 90 }}>
        <Text
          style={{
            color: "#dc2626",
            fontSize: 14,
            fontFamily: "PlusJakartaSans_600SemiBold",
          }}
        >
          {formatRupees(flat.monthly_amount * count)}
        </Text>
        <View
          style={{
            backgroundColor: "#ffe2e2",
            borderRadius: 999,
            paddingHorizontal: 8,
            paddingVertical: 2,
          }}
        >
          <Text
            style={{
              color: "#dc2626",
              fontSize: 12,
              fontFamily: "PlusJakartaSans_500Medium",
            }}
          >
            {getMonthRangeLabel(overdueMonths)}
          </Text>
        </View>
      </View>
    </View>
  );
}

interface Props {
  flats: Flat[];
  allPayments: Payment[];
  currentMonthPayments: Payment[];
  month?: string;
}

export default function YetToPayList({ flats, allPayments, currentMonthPayments, month }: Props) {
  const currentMonth = month ?? getCurrentMonth();
  const paidFlatIds = new Set(currentMonthPayments.map((p) => p.flat_id));

  const unpaidFlats = flats
    .filter((f) => !paidFlatIds.has(f.id))
    .map((f) => getOverdueInfo(f, allPayments, currentMonth))
    .filter((info) => info.overdueMonths.length > 0)
    .sort((a, b) => b.overdueMonths.length - a.overdueMonths.length);

  return (
    <View style={{ paddingBottom: 16 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <Text
          style={{
            color: "#111118",
            fontSize: 16,
            fontFamily: "PlusJakartaSans_600SemiBold",
          }}
        >
          Yet to pay
        </Text>
        {unpaidFlats.length > 0 && (
          <View
            style={{
              backgroundColor: "#f0f2f6",
              borderRadius: 999,
              paddingHorizontal: 10,
              paddingVertical: 3,
            }}
          >
            <Text
              style={{
                color: "#4a4a57",
                fontSize: 12,
                fontFamily: "Inter_500Medium",
              }}
            >
              {unpaidFlats.length}
            </Text>
          </View>
        )}
      </View>

      {flats.length === 0 ? (
        <View
          style={{
            backgroundColor: "#f0f2f6",
            borderRadius: 16,
            padding: 24,
            alignItems: "center",
          }}
        >
          <Text
            style={{
              color: "#525261",
              fontSize: 14,
              textAlign: "center",
              fontFamily: "PlusJakartaSans_400Regular",
            }}
          >
            No flats added yet. Go to All Flats to add residents.
          </Text>
        </View>
      ) : unpaidFlats.length === 0 ? (
        <View
          style={{
            backgroundColor: "#f0f2f6",
            borderRadius: 16,
            padding: 24,
            alignItems: "center",
          }}
        >
          <CheckCircleIcon size={32} color="#16A34A" />
          <Text
            style={{
              color: "#525261",
              fontSize: 14,
              marginTop: 8,
              fontFamily: "PlusJakartaSans_400Regular",
            }}
          >
            All flats paid this month!
          </Text>
        </View>
      ) : (
        unpaidFlats.map((info, i) => (
          <View
            key={info.flat.id}
            style={
              i < unpaidFlats.length - 1
                ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#c8cbd4" }
                : undefined
            }
          >
            <FlatRow info={info} />
          </View>
        ))
      )}
    </View>
  );
}
