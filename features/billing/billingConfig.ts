import Constants from 'expo-constants'
import { Platform } from 'react-native'

type BillingExtra = {
  billing?: {
    iosProSubscriptionProductId?: string
    androidProSubscriptionProductId?: string
    iosRevenueCatApiKey?: string
    androidRevenueCatApiKey?: string
    proEntitlementId?: string
  }
}

const getBillingExtra = () => {
  const extra = (Constants.expoConfig?.extra ?? {}) as BillingExtra
  return extra.billing ?? {}
}

export const getProProductId = () => {
  const billing = getBillingExtra()
  if (Platform.OS === 'ios') return billing.iosProSubscriptionProductId ?? null
  if (Platform.OS === 'android') return billing.androidProSubscriptionProductId ?? null
  return null
}

export const getRevenueCatApiKey = () => {
  const billing = getBillingExtra()
  if (Platform.OS === 'ios') return billing.iosRevenueCatApiKey ?? null
  if (Platform.OS === 'android') return billing.androidRevenueCatApiKey ?? null
  return null
}

export const getProEntitlementId = () => {
  const billing = getBillingExtra()
  return billing.proEntitlementId ?? null
}
