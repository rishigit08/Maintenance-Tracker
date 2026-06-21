import { View, Text } from "react-native";
import { PaidFlatsIcon, PendingFlatsIcon } from "@/components/icons/AppIcons";
import { formatRupees } from "@/lib/formatters";

interface Props {
  income: number;
  expenses: number;
  paid: number;
  pending: number;
}

type DotProps = { color: string };

function Dot({ color }: DotProps) {
  return (
    <View
      style={{
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: color,
      }}
    />
  );
}

interface TileProps {
  indicator: React.ReactNode;
  label: string;
  value: string;
}

function StatTile({ indicator, label, value }: TileProps) {
  return (
    // Figma: card p:16, gap:16 between indicator row and value
    <View
      style={{
        flex: 1,
        backgroundColor: "#f0f2f6",
        borderRadius: 16,
        padding: 16,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 }}>
        {indicator}
        <Text
          style={{
            color: "#525261",
            fontSize: 12,
            fontFamily: "PlusJakartaSans_600SemiBold",
            letterSpacing: -0.24,
          }}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{
          color: "#111118",
          fontSize: 20,
          fontFamily: "PlusJakartaSans_600SemiBold",
          letterSpacing: -0.4,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

export default function StatsGrid({ income, expenses, paid, pending }: Props) {
  return (
    <View style={{ marginBottom: 20, paddingBottom: 20 }}>
      <Text
        style={{
          color: "#111118",
          fontSize: 16,
          fontFamily: "PlusJakartaSans_600SemiBold",
          marginBottom: 12,
        }}
      >
        This month
      </Text>
      <View style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
        <StatTile
          indicator={<Dot color="#16a34a" />}
          label="Income"
          value={formatRupees(income)}
        />
        <StatTile
          indicator={<Dot color="#dc2626" />}
          label="Expenses"
          value={formatRupees(expenses)}
        />
      </View>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <StatTile
          indicator={<PaidFlatsIcon size={20} color="#525261" />}
          label="Paid Flats"
          value={`${paid}`}
        />
        <StatTile
          indicator={<PendingFlatsIcon size={20} color="#525261" />}
          label="Pending Flats"
          value={`${pending}`}
        />
      </View>
    </View>
  );
}
