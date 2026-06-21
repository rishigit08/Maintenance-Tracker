import { useState } from "react";
import { Modal, View, Text, TouchableOpacity, Pressable } from "react-native";

const MONTHS = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec",
];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

interface Props {
  visible: boolean;
  value: Date;
  minDate?: Date;
  maxDate?: Date;
  onConfirm: (date: Date) => void;
  onCancel: () => void;
}

export default function DatePickerModal({
  visible,
  value,
  minDate,
  maxDate,
  onConfirm,
  onCancel,
}: Props) {
  const [viewYear, setViewYear] = useState(value.getFullYear());
  const [viewMonth, setViewMonth] = useState(value.getMonth());
  const [selected, setSelected] = useState(value);

  const firstDOW = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDOW).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const goToPrev = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  };
  const goToNext = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  };

  const isDisabled = (day: number) => {
    const d = new Date(viewYear, viewMonth, day);
    if (minDate) {
      const min = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate());
      if (d < min) return true;
    }
    if (maxDate) {
      const max = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate());
      if (d > max) return true;
    }
    return false;
  };

  const isSel = (day: number) =>
    selected.getFullYear() === viewYear &&
    selected.getMonth() === viewMonth &&
    selected.getDate() === day;

  const handleDay = (day: number) => {
    if (!isDisabled(day)) setSelected(new Date(viewYear, viewMonth, day));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", alignItems: "center" }}
        onPress={onCancel}
      >
        <Pressable onPress={() => {}}>
          <View
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 20,
              padding: 20,
              width: 320,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
              elevation: 12,
            }}
          >
            {/* Month / year nav */}
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <TouchableOpacity onPress={goToPrev} style={{ padding: 8, borderRadius: 8 }} activeOpacity={0.7}>
                <Text style={{ fontSize: 20, color: "#4F46E5", lineHeight: 22 }}>‹</Text>
              </TouchableOpacity>
              <Text style={{ fontFamily: "PlusJakartaSans_600SemiBold", fontSize: 15, color: "#111118" }}>
                {MONTHS[viewMonth]} {viewYear}
              </Text>
              <TouchableOpacity onPress={goToNext} style={{ padding: 8, borderRadius: 8 }} activeOpacity={0.7}>
                <Text style={{ fontSize: 20, color: "#4F46E5", lineHeight: 22 }}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Day-of-week header */}
            <View style={{ flexDirection: "row", marginBottom: 6 }}>
              {DOW.map(d => (
                <Text
                  key={d}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    fontSize: 11,
                    color: "#9CA3AF",
                    fontFamily: "PlusJakartaSans_500Medium",
                  }}
                >
                  {d}
                </Text>
              ))}
            </View>

            {/* Day grid */}
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              {cells.map((day, i) => (
                <View
                  key={i}
                  style={{ width: "14.2857%", aspectRatio: 1, alignItems: "center", justifyContent: "center" }}
                >
                  {day !== null && (
                    <TouchableOpacity
                      onPress={() => handleDay(day)}
                      disabled={isDisabled(day)}
                      activeOpacity={0.7}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        backgroundColor: isSel(day) ? "#4F46E5" : "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontFamily: "PlusJakartaSans_500Medium",
                          color: isDisabled(day)
                            ? "#D1D5DB"
                            : isSel(day)
                            ? "#ffffff"
                            : "#111118",
                        }}
                      >
                        {day}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>

            {/* Actions */}
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 12, marginTop: 18 }}>
              <TouchableOpacity onPress={onCancel} style={{ paddingHorizontal: 16, paddingVertical: 10 }} activeOpacity={0.7}>
                <Text style={{ color: "#525261", fontFamily: "PlusJakartaSans_600SemiBold", fontSize: 14 }}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onConfirm(selected)}
                activeOpacity={0.8}
                style={{
                  backgroundColor: "#4F46E5",
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderRadius: 10,
                }}
              >
                <Text style={{ color: "#ffffff", fontFamily: "PlusJakartaSans_600SemiBold", fontSize: 14 }}>
                  Confirm
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
