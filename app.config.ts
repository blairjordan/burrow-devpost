import 'dotenv/config'
import type { ConfigContext, ExpoConfig } from 'expo/config'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Burrow',
  slug: config.slug ?? 'burrow',
  extra: {
    ...config.extra,
    billing: {
      ...(config.extra?.billing ?? {}),
      iosRevenueCatApiKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '',
      androidRevenueCatApiKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
    },
  },
})
