import { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ArrowBackIcon } from "@/components/icons/AppIcons";
import Loader from "@/components/Loader";
import {
  getSupervisorTemplate,
  getBalanceTemplate,
  saveSupervisorTemplate,
  saveBalanceTemplate,
  DEFAULT_SUPERVISOR_TEMPLATE,
  DEFAULT_BALANCE_TEMPLATE,
} from "@/lib/templates";

// Strip outer { } for display inside chips
const VARIABLES = [
  "month", "today",
  "opening_balance", "total_income", "total_funds",
  "total_expenses", "closing_balance",
  "online_amount", "cash_amount",
  "paid_flats", "pending_flats",
  "opening_online",
  "supervisor_income_lines", "supervisor_income_total",
  "supervisor_expense_lines", "supervisor_expense_total",
  "closing_online",
];

// ── Smart template text-input ─────────────────────────────────────────────────
interface TemplateInputProps {
  value: string;
  onChange: (text: string) => void;
}

function TemplateInput({ value, onChange }: TemplateInputProps) {
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [showPicker, setShowPicker]   = useState(false);
  const [atIndex, setAtIndex]         = useState(-1);
  const [filter, setFilter]           = useState("");
  const [containerH, setContainerH]   = useState(0);

  // Recompute picker state whenever text or cursor changes
  useEffect(() => {
    const cursor = selection.start;
    const upTo   = value.slice(0, cursor);
    const lastAt = upTo.lastIndexOf("@");

    if (lastAt >= 0) {
      const between = upTo.slice(lastAt + 1);
      // Show only if between @ and cursor are plain word chars (no spaces / newlines)
      if (/^\w*$/.test(between)) {
        setAtIndex(lastAt);
        setFilter(between.toLowerCase());
        setShowPicker(true);
        return;
      }
    }
    setShowPicker(false);
    setAtIndex(-1);
    setFilter("");
  }, [selection, value]);

  const filtered = filter
    ? VARIABLES.filter(v => v.includes(filter))
    : VARIABLES;

  const insertVar = (varName: string) => {
    // Replace "@[typed]" with "{varName}"
    const typedLen = filter.length + 1; // includes the "@"
    const before   = value.slice(0, atIndex);
    const after    = value.slice(atIndex + typedLen);
    onChange(before + `{${varName}}` + after);
    setShowPicker(false);
  };

  return (
    <View style={{ zIndex: showPicker ? 100 : 1 }}>
      <View
        onLayout={(e) => setContainerH(e.nativeEvent.layout.height)}
        style={{
          backgroundColor: "#f9fafb",
          borderRadius: 16,
          borderWidth: 0.5,
          borderColor: "#f0f0f0",
          overflow: "hidden",
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChange}
          onSelectionChange={({ nativeEvent: { selection: sel } }) =>
            setSelection(sel)
          }
          multiline
          textAlignVertical="top"
          style={{
            padding: 16,
            minHeight: 220,
            color: "#111118",
            fontSize: 13,
            fontFamily: "Inter_400Regular",
            lineHeight: 22,
          }}
        />
      </View>

      {/* Subtle hint shown below each input */}
      <Text
        style={{
          color: "#9CA3AF",
          fontSize: 11,
          fontFamily: "PlusJakartaSans_400Regular",
          marginTop: 6,
          marginLeft: 4,
        }}
      >
        Type @ to insert a variable
      </Text>

      {/* Variable dropdown — floats just below the input box */}
      {showPicker && filtered.length > 0 && (
        <View
          style={{
            position: "absolute",
            top: containerH + 4,
            left: 0,
            right: 0,
            zIndex: 200,
            backgroundColor: "#ffffff",
            borderRadius: 12,
            borderWidth: 0.5,
            borderColor: "#e5e7eb",
            shadowColor: "#000000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.08,
            shadowRadius: 12,
            elevation: 8,
            maxHeight: 200,
            overflow: "hidden",
          }}
        >
          <ScrollView
            keyboardShouldPersistTaps="always"
            showsVerticalScrollIndicator={false}
          >
            {filtered.map((v, index) => (
              <TouchableOpacity
                key={v}
                onPress={() => insertVar(v)}
                activeOpacity={0.7}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 11,
                  borderBottomWidth: index < filtered.length - 1 ? 0.5 : 0,
                  borderBottomColor: "#f3f4f5",
                }}
              >
                <Text
                  style={{
                    color: "#4F46E5",
                    fontSize: 13,
                    fontFamily: "Inter_600SemiBold",
                  }}
                >
                  {`{${v}}`}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────
export default function EditTemplatesScreen() {
  const [supervisorTpl, setSupervisorTpl] = useState("");
  const [balanceTpl, setBalanceTpl]       = useState("");
  const [loading, setLoading]             = useState(true);
  const [saving, setSaving]               = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sup, bal] = await Promise.all([
        getSupervisorTemplate(),
        getBalanceTemplate(),
      ]);
      setSupervisorTpl(sup);
      setBalanceTpl(bal);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all([
        saveSupervisorTemplate(supervisorTpl),
        saveBalanceTemplate(balanceTpl),
      ]);
      Alert.alert("Saved", "Templates updated successfully.");
      router.back();
    } catch {
      Alert.alert("Error", "Failed to save templates. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      {/* Header */}
      <SafeAreaView edges={["top", "left", "right"]} style={{ backgroundColor: "#ffffff" }}>
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <ArrowBackIcon size={20} color="#4f46e5" />
          <Text
            style={{
              fontSize: 15,
              fontFamily: "PlusJakartaSans_500Medium",
              color: "#4f46e5",
            }}
          >
            Edit Templates
          </Text>
        </TouchableOpacity>
      </SafeAreaView>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Loader />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ── Supervisor Summary ─────────────────────────────── */}
            <View style={{ marginBottom: 24, zIndex: 2 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: "#4F46E5",
                      marginRight: 8,
                    }}
                  />
                  <Text
                    style={{
                      color: "#111118",
                      fontSize: 16,
                      fontFamily: "PlusJakartaSans_600SemiBold",
                    }}
                  >
                    Supervisor Summary
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSupervisorTpl(DEFAULT_SUPERVISOR_TEMPLATE)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={{
                      color: "#4F46E5",
                      fontSize: 13,
                      fontFamily: "PlusJakartaSans_500Medium",
                    }}
                  >
                    Reset
                  </Text>
                </TouchableOpacity>
              </View>
              <TemplateInput value={supervisorTpl} onChange={setSupervisorTpl} />
            </View>

            {/* ── Balance Sheet ──────────────────────────────────── */}
            <View style={{ marginBottom: 20, zIndex: 1 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: "#16A34A",
                      marginRight: 8,
                    }}
                  />
                  <Text
                    style={{
                      color: "#111118",
                      fontSize: 16,
                      fontFamily: "PlusJakartaSans_600SemiBold",
                    }}
                  >
                    Monthly Balance Sheet
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setBalanceTpl(DEFAULT_BALANCE_TEMPLATE)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={{
                      color: "#4F46E5",
                      fontSize: 13,
                      fontFamily: "PlusJakartaSans_500Medium",
                    }}
                  >
                    Reset
                  </Text>
                </TouchableOpacity>
              </View>
              <TemplateInput value={balanceTpl} onChange={setBalanceTpl} />
            </View>
          </ScrollView>

          {/* Save button */}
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
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.8}
                style={{
                  backgroundColor: saving ? "#9CA3AF" : "#4F46E5",
                  borderRadius: 16,
                  paddingVertical: 16,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: "#ffffff",
                    fontSize: 16,
                    fontFamily: "PlusJakartaSans_600SemiBold",
                  }}
                >
                  {saving ? "Saving…" : "Save Templates"}
                </Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}
