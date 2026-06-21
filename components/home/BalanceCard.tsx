import { View, Text } from "react-native";
import { WalletIcon, CashIcon } from "@/components/icons/AppIcons";
import { formatRupees } from "@/lib/formatters";
import { BalanceLog } from "@/types";

interface Props {
  balance: BalanceLog | null;
}

export default function BalanceCard({ balance }: Props) {
  const closing = balance?.closing_balance ?? 0;
  const online = balance?.online_amount ?? 0;
  const cash = balance?.cash_amount ?? 0;

  return (
    // Figma: Balance Card — px:16 py:24 internal, gap:20 between balance and sub-row
    <View
      style={{
        backgroundColor: "#f0f2f6",
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 24,
        marginBottom: 20, // Figma root gap:20 between sections
        gap: 20,
      }}
    >
      {/* Net Balance */}
      <View style={{ gap: 2 }}>
        <Text
          style={{
            color: "#525261",
            fontSize: 12,
            fontFamily: "PlusJakartaSans_600SemiBold",
          }}
        >
          Net Balance
        </Text>
        <Text
          style={{
            color: "#111118",
            fontSize: 36,
            fontFamily: "PlusJakartaSans_600SemiBold",
            letterSpacing: -0.72,
          }}
        >
          {formatRupees(closing)}
        </Text>
      </View>

      {/* Sub row — Figma: justify-between, each column flex-col gap:12 */}
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {/* Online */}
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <WalletIcon size={18} color="#525261" />
            <Text
              style={{
                color: "#525261",
                fontSize: 12,
                fontFamily: "PlusJakartaSans_600SemiBold",
              }}
            >
              Online (supervisor)
            </Text>
          </View>
          <Text
            style={{
              color: "#111118",
              fontSize: 16,
              fontFamily: "PlusJakartaSans_600SemiBold",
            }}
          >
            {formatRupees(online)}
          </Text>
        </View>

        {/* Cash */}
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <CashIcon size={18} color="#525261" />
            <Text
              style={{
                color: "#525261",
                fontSize: 12,
                fontFamily: "PlusJakartaSans_600SemiBold",
              }}
            >
              Cash (treasurer)
            </Text>
          </View>
          <Text
            style={{
              color: "#111118",
              fontSize: 16,
              fontFamily: "PlusJakartaSans_600SemiBold",
            }}
          >
            {formatRupees(cash)}
          </Text>
        </View>
      </View>
    </View>
  );
}
