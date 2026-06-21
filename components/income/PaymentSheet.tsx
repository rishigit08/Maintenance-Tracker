import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Animated,
  Pressable,
} from "react-native";
import { WalletIcon, CashIcon, ChevronDownIcon } from "@/components/icons/AppIcons";
import { formatRupees, getMonthRangeLabel } from "@/lib/formatters";
import { Flat } from "@/types";

export interface PaymentTarget {
  flat: Flat;
  overdueMonths: string[];
  totalDue: number;
}

interface Props {
  targets: PaymentTarget[] | null;
  onClose: () => void;
  onPay: (mode: "upi" | "cash") => Promise<void>;
  /** Record `count` total consecutive months (incl. dues) for a single flat. */
  onAdvancePay?: (count: number, mode: "upi" | "cash") => Promise<void>;
}

const ADVANCE_COUNTS = [2, 3, 4, 5, 6, 7, 8];

export default function PaymentSheet({ targets, onClose, onPay, onAdvancePay }: Props) {
  const [saving, setSaving] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"upi" | "cash" | null>(null);
  const [advanceMode, setAdvanceMode] = useState(false);
  const [advanceCount, setAdvanceCount] = useState(2);
  const [countOpen, setCountOpen] = useState(false);

  const visible = !!targets && targets.length > 0;
  const translateY = useRef(new Animated.Value(600)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      setSelectedMode(null);
      setAdvanceMode(false);
      setAdvanceCount(2);
      setCountOpen(false);
    }
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: visible ? 1 : 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: visible ? 0 : 600,
        useNativeDriver: true,
        damping: 24,
        stiffness: 240,
      }),
    ]).start();
  }, [visible]);

  const isSingle = targets?.length === 1;
  const single = isSingle ? targets![0] : null;

  const title = single
    ? `${single.flat.flat_number}  ${single.flat.owner_name}`
    : `${targets?.length ?? 0} flats selected`;

  const subtitle = (() => {
    if (!targets) return "";
    if (advanceMode && single) {
      const total = advanceCount * single.flat.monthly_amount;
      return `${advanceCount} months · ${formatRupees(total)}`;
    }
    if (single) {
      const count = single.overdueMonths.length;
      const range = getMonthRangeLabel(single.overdueMonths);
      return `${count} month${count !== 1 ? "s" : ""} due · ${formatRupees(single.totalDue)}${range ? ` (${range})` : ""}`;
    }
    const total = targets.reduce((s, t) => s + t.totalDue, 0);
    const months = targets.reduce((s, t) => s + t.overdueMonths.length, 0);
    return `${months} months · ${formatRupees(total)}`;
  })();

  const handleConfirm = async () => {
    if (!selectedMode) return;
    setSaving(true);
    if (advanceMode && onAdvancePay) {
      await onAdvancePay(advanceCount, selectedMode);
    } else {
      await onPay(selectedMode);
    }
    setSaving(false);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={{ flex: 1 }}>
        {/* Dark overlay — fades in independently of sheet */}
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            { backgroundColor: "rgba(0,0,0,0.4)", opacity: overlayOpacity },
          ]}
          pointerEvents="none"
        />
        {/* Tap above sheet to dismiss */}
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        {/* Sheet — slides up */}
        <Pressable onPress={() => {}}>
          <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
            <View style={styles.handle} />

            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
              </View>
              {single && onAdvancePay && (
                <TouchableOpacity
                  onPress={() => {
                    setAdvanceMode((v) => !v);
                    setCountOpen(false);
                  }}
                  disabled={saving}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.advanceLink}>
                    {advanceMode ? "Regular" : "Advance Payment"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {advanceMode && single ? (
              <>
                {/* Month count dropdown */}
                <Text style={styles.fieldLabel}>Months to pay</Text>
                <TouchableOpacity
                  style={styles.dropdown}
                  onPress={() => setCountOpen((v) => !v)}
                  disabled={saving}
                  activeOpacity={0.75}
                >
                  <Text style={styles.dropdownText}>{advanceCount} months</Text>
                  <View style={{ transform: [{ rotate: countOpen ? "180deg" : "0deg" }] }}>
                    <ChevronDownIcon size={16} color="#525261" />
                  </View>
                </TouchableOpacity>
                {countOpen && (
                  <View style={styles.dropdownList}>
                    {ADVANCE_COUNTS.map((n) => (
                      <TouchableOpacity
                        key={n}
                        style={[styles.dropdownItem, n === advanceCount && styles.dropdownItemActive]}
                        onPress={() => {
                          setAdvanceCount(n);
                          setCountOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            n === advanceCount && styles.dropdownItemTextActive,
                          ]}
                        >
                          {n} months
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Payment mode — compact UPI / Cash */}
                <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Payment mode</Text>
                <View style={styles.modeRow}>
                  <TouchableOpacity
                    style={[styles.modeBtn, selectedMode === "upi" && styles.modeBtnActive]}
                    onPress={() => setSelectedMode("upi")}
                    disabled={saving}
                    activeOpacity={0.75}
                  >
                    <WalletIcon size={16} color={selectedMode === "upi" ? "#4f46e5" : "#525261"} />
                    <Text style={[styles.modeBtnText, selectedMode === "upi" && styles.modeBtnTextActive]}>
                      UPI
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modeBtn, selectedMode === "cash" && styles.modeBtnActive]}
                    onPress={() => setSelectedMode("cash")}
                    disabled={saving}
                    activeOpacity={0.75}
                  >
                    <CashIcon size={16} color={selectedMode === "cash" ? "#4f46e5" : "#525261"} />
                    <Text style={[styles.modeBtnText, selectedMode === "cash" && styles.modeBtnTextActive]}>
                      Cash
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                {/* UPI option */}
                <TouchableOpacity
                  style={[styles.option, selectedMode === "upi" && styles.optionSelected]}
                  onPress={() => setSelectedMode("upi")}
                  disabled={saving}
                  activeOpacity={0.75}
                >
                  <WalletIcon color={selectedMode === "upi" ? "#4f46e5" : "#525261"} size={20} />
                  <Text style={[styles.optionTitle, selectedMode === "upi" && styles.optionTitleSelected]}>
                    UPI / Online
                  </Text>
                </TouchableOpacity>

                {/* Cash option */}
                <TouchableOpacity
                  style={[styles.option, selectedMode === "cash" && styles.optionSelected]}
                  onPress={() => setSelectedMode("cash")}
                  disabled={saving}
                  activeOpacity={0.75}
                >
                  <CashIcon color={selectedMode === "cash" ? "#4f46e5" : "#525261"} size={20} />
                  <Text style={[styles.optionTitle, selectedMode === "cash" && styles.optionTitleSelected]}>
                    Cash
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {/* Confirm button — enabled only when a mode is selected */}
            <TouchableOpacity
              style={[styles.confirmBtn, !selectedMode && styles.confirmBtnDisabled, { marginTop: 16 }]}
              onPress={handleConfirm}
              disabled={!selectedMode || saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={[styles.confirmText, !selectedMode && styles.confirmTextDisabled]}>
                  Confirm payment
                </Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingBottom: 40,
    paddingTop: 12,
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
    alignItems: "flex-start",
    marginBottom: 16,
  },
  advanceLink: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#4f46e5",
    marginTop: 2,
  },
  title: {
    fontSize: 16,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#111118",
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#525261",
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  dropdownText: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#111118",
  },
  dropdownList: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownItemActive: {
    backgroundColor: "#eef2ff",
  },
  dropdownItemText: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  dropdownItemTextActive: {
    color: "#4f46e5",
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  modeRow: {
    flexDirection: "row",
    gap: 10,
  },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#f9fafb",
  },
  modeBtnActive: {
    borderColor: "#4f46e5",
    backgroundColor: "#eef2ff",
  },
  modeBtnText: {
    fontSize: 14,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  modeBtnTextActive: {
    color: "#4f46e5",
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
    marginBottom: 16,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#f0f0f0",
    gap: 14,
    marginBottom: 10,
  },
  optionSelected: {
    borderColor: "#4f46e5",
    backgroundColor: "#eef2ff",
  },
  optionTitle: {
    flex: 1,
    fontSize: 15,
    fontFamily: "PlusJakartaSans_500Medium",
    color: "#525261",
  },
  optionTitleSelected: {
    color: "#4f46e5",
    fontFamily: "PlusJakartaSans_600SemiBold",
  },
  confirmBtn: {
    marginTop: 8,
    paddingVertical: 15,
    alignItems: "center",
    backgroundColor: "#4f46e5",
    borderRadius: 12,
  },
  confirmBtnDisabled: {
    backgroundColor: "#e5e7eb",
  },
  confirmText: {
    fontSize: 15,
    fontFamily: "PlusJakartaSans_600SemiBold",
    color: "#ffffff",
  },
  confirmTextDisabled: {
    color: "#9ca3af",
  },
});
