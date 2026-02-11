import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import Constants from 'expo-constants'
import 'react-native-reanimated'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import '../global.css'
import * as Sentry from '@sentry/react-native'

import { useColorScheme } from '@/hooks/use-color-scheme'
import { BillingProvider } from '@/providers/BillingProvider'
import { ErrorProvider } from '@/providers/ErrorProvider'
import { MobileViewportProvider } from '@/providers/MobileViewportProvider'
import { QueryProvider } from '@/providers/QueryProvider'
import { SupabaseProvider } from '@/providers/SupabaseProvider'

const sentryDsn =
  (Constants.expoConfig?.extra as { sentryDsn?: string } | undefined)?.sentryDsn ??
  process.env.EXPO_PUBLIC_SENTRY_DSN ??
  null

const sentryOptions: Sentry.ReactNativeOptions = {}

if (sentryDsn) {
  sentryOptions.dsn = sentryDsn
}

Sentry.init(sentryOptions)

export default Sentry.wrap(function RootLayout() {
  const colorScheme = useColorScheme()
  const background = '#F0F0F0'

  const theme =
    colorScheme === 'dark'
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            background,
            card: background,
          },
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            background,
            card: background,
          },
        }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SupabaseProvider>
          <ErrorProvider>
            <BillingProvider>
              <QueryProvider>
                <ThemeProvider value={theme}>
                  <MobileViewportProvider>
                    <Stack
                      screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: background },
                      }}
                    >
                      <Stack.Screen name="index" />
                      <Stack.Screen name="(tabs)" />
                      <Stack.Screen
                        name="filters"
                        options={{
                          presentation: 'formSheet',
                          gestureEnabled: true,
                          sheetAllowedDetents: [0.35],
                          sheetInitialDetentIndex: 0,
                          sheetGrabberVisible: true,
                          sheetCornerRadius: 24,
                          sheetExpandsWhenScrolledToEdge: false,
                        }}
                      />
                      <Stack.Screen
                        name="shopping-list/options"
                        options={{
                          presentation: 'formSheet',
                          gestureEnabled: true,
                          sheetAllowedDetents: [0.32],
                          sheetInitialDetentIndex: 0,
                          sheetGrabberVisible: true,
                          sheetCornerRadius: 24,
                          sheetExpandsWhenScrolledToEdge: false,
                        }}
                      />
                      <Stack.Screen
                        name="planner/options"
                        options={{
                          presentation: 'formSheet',
                          gestureEnabled: true,
                          sheetAllowedDetents: [0.3],
                          sheetInitialDetentIndex: 0,
                          sheetGrabberVisible: true,
                          sheetCornerRadius: 24,
                          sheetExpandsWhenScrolledToEdge: false,
                        }}
                      />
                      <Stack.Screen
                        name="planner/ai-fill-week"
                        options={{
                          presentation: 'formSheet',
                          gestureEnabled: true,
                          sheetAllowedDetents: [0.9],
                          sheetInitialDetentIndex: 0,
                          sheetGrabberVisible: true,
                          sheetCornerRadius: 24,
                          sheetExpandsWhenScrolledToEdge: false,
                        }}
                      />
                    </Stack>
                    <StatusBar style="dark" />
                  </MobileViewportProvider>
                </ThemeProvider>
              </QueryProvider>
            </BillingProvider>
          </ErrorProvider>
        </SupabaseProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
})
