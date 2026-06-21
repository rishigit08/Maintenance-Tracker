import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { mockSupabase } from "./mockClient";

const rawUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseUrl =
  rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
    ? rawUrl
    : "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder";

// Offline preview: when EXPO_PUBLIC_USE_MOCK_DATA === "1" the app serves sample
// data from lib/mockClient instead of hitting Supabase. Gated on __DEV__ so a
// release APK (where __DEV__ === false) ALWAYS uses real Supabase, regardless of
// the flag — there is no way for mock data to leak into a production build.
const useMock = __DEV__ && process.env.EXPO_PUBLIC_USE_MOCK_DATA === "1";

export const supabase: any = useMock
  ? mockSupabase
  : createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
