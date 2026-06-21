import { Tabs } from "expo-router";
import {
  HomeIcon,
  HomeFilledIcon,
  ExpensesIcon,
  ExpensesFilledIcon,
  IncomeIcon,
  IncomeFilledIcon,
  LogIcon,
  LogFilledIcon,
} from "@/components/icons/AppIcons";

const ACCENT = "#4F46E5";
const GRAY = "#525261";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: GRAY,
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: "#f3f4f5",
          borderTopWidth: 1,
          paddingBottom: 4,
          height: 72,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontFamily: "PlusJakartaSans_500Medium",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) =>
            focused ? (
              <HomeFilledIcon color={ACCENT} size={22} />
            ) : (
              <HomeIcon color={GRAY} size={22} />
            ),
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: "Expenses",
          tabBarIcon: ({ focused }) =>
            focused ? (
              <ExpensesFilledIcon color={ACCENT} size={22} />
            ) : (
              <ExpensesIcon color={GRAY} size={22} />
            ),
        }}
      />
      <Tabs.Screen
        name="flats"
        options={{
          title: "Income",
          tabBarIcon: ({ focused }) =>
            focused ? (
              <IncomeFilledIcon color={ACCENT} size={22} />
            ) : (
              <IncomeIcon color={GRAY} size={22} />
            ),
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: "Log",
          tabBarIcon: ({ focused }) =>
            focused ? (
              <LogFilledIcon color={ACCENT} size={22} />
            ) : (
              <LogIcon color={GRAY} size={22} />
            ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
