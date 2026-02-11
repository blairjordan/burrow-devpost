import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import * as WebBrowser from 'expo-web-browser'
import Constants from 'expo-constants'
import { AppState, Platform } from 'react-native'
import 'react-native-url-polyfill/auto'

import type { Database } from '@/types/database'

WebBrowser.maybeCompleteAuthSession()

const resolveSupabaseUrl = () => {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL
  if (!url) return url

  // When running on a physical device, `localhost` points at the device itself.
  // Rewrite to the Metro host so native builds can reach a locally running Supabase.
  if (Platform.OS !== 'web' && (url.includes('localhost') || url.includes('127.0.0.1'))) {
    const host =
      Constants.expoGoConfig?.debuggerHost?.split(':')[0] ??
      Constants.expoConfig?.hostUri?.split(':')[0]

    if (host) {
      return url.replace('localhost', host).replace('127.0.0.1', host)
    }
  }

  return url
}

const supabaseUrl = resolveSupabaseUrl()
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
const shouldDetectSessionInUrl = Platform.OS === 'web'

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase env is missing. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in mobile/.env',
  )
}

const authStorage = Platform.OS === 'web' ? undefined : AsyncStorage

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    flowType: 'pkce',
    detectSessionInUrl: shouldDetectSessionInUrl,
  },
})

if (Platform.OS !== 'web') {
  // Refresh auth tokens while the app is active on native.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh()
    } else {
      supabase.auth.stopAutoRefresh()
    }
  })
}
