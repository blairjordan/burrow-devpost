import type { CustomerInfo, PurchasesOfferings, PurchasesPackage } from 'react-native-purchases'
import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Platform } from 'react-native'
import Purchases from 'react-native-purchases'
import PurchasesUI from 'react-native-purchases-ui'

import { createErrorContext } from '@/lib/errorContext'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useSupabase } from '@/providers/SupabaseProvider'
import {
  getProEntitlementId,
  getProProductId,
  getRevenueCatApiKey,
} from '@/features/billing/billingConfig'

type BillingContextValue = {
  customerInfo: CustomerInfo | null
  offerings: PurchasesOfferings | null
  monthlyPackage: PurchasesPackage | null
  yearlyPackage: PurchasesPackage | null
  isConfigured: boolean
  isReady: boolean
  isPro: boolean
  purchasePackage: (packageToBuy: PurchasesPackage) => Promise<CustomerInfo | null>
  restorePurchases: () => Promise<CustomerInfo | null>
  refreshCustomerInfo: () => Promise<CustomerInfo | null>
  presentPaywall: () => Promise<void>
  presentCustomerCenter: () => Promise<void>
}

const BillingContext = createContext<BillingContextValue | null>(null)

const isAnonymousAppUserId = (appUserId: string) => appUserId.startsWith('$RCAnonymousID:')

const normalizeEntitlementId = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

export const BillingProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useSupabase()
  const { reportError, reportWarning } = useErrorReporter()
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null)
  const [offerings, setOfferings] = useState<PurchasesOfferings | null>(null)
  const [isReady, setIsReady] = useState(false)

  const revenueCatApiKey = getRevenueCatApiKey()
  const proEntitlementId = getProEntitlementId()
  const proProductId = getProProductId()
  const isConfigured =
    Platform.OS !== 'web' && Boolean(revenueCatApiKey) && Boolean(proEntitlementId)

  const packages = offerings?.current?.availablePackages ?? []
  const monthlyPackage =
    packages.find((availablePackage) => availablePackage.identifier === 'monthly') ?? null
  const yearlyPackage =
    packages.find((availablePackage) => availablePackage.identifier === 'yearly') ?? null

  const proProductIds = useMemo(() => {
    const ids = [
      proProductId,
      monthlyPackage?.product.identifier,
      yearlyPackage?.product.identifier,
    ].filter((productId): productId is string => Boolean(productId))
    return Array.from(new Set(ids))
  }, [monthlyPackage?.product.identifier, proProductId, yearlyPackage?.product.identifier])

  const hasActiveSubscription = useMemo(() => {
    if (!customerInfo) return false
    if (proProductIds.length === 0) return customerInfo.activeSubscriptions.length > 0
    return customerInfo.activeSubscriptions.some((subscription) =>
      proProductIds.includes(subscription),
    )
  }, [customerInfo, proProductIds])

  const hasActiveEntitlement = useMemo(() => {
    if (!customerInfo) return false
    const activeEntitlements = Object.keys(customerInfo.entitlements.active)
    if (!proEntitlementId) return activeEntitlements.length > 0
    const target = normalizeEntitlementId(proEntitlementId)
    return activeEntitlements.some((entitlement) => normalizeEntitlementId(entitlement) === target)
  }, [customerInfo, proEntitlementId])

  const isPro = hasActiveEntitlement || hasActiveSubscription

  const refreshCustomerInfo = useCallback(async () => {
    const info = await Purchases.getCustomerInfo()
    setCustomerInfo(info)
    return info
  }, [])

  const refreshOfferings = useCallback(async () => {
    const nextOfferings = await Purchases.getOfferings()
    setOfferings(nextOfferings)
    return nextOfferings
  }, [])

  const purchasePackage = useCallback(async (packageToBuy: PurchasesPackage) => {
    const { customerInfo: updatedInfo } = await Purchases.purchasePackage(packageToBuy)
    setCustomerInfo(updatedInfo)
    return updatedInfo
  }, [])

  const restorePurchases = useCallback(async () => {
    const info = await Purchases.restorePurchases()
    setCustomerInfo(info)
    return info
  }, [])

  const presentPaywall = useCallback(async () => {
    const defaultOffering = offerings?.all?.default ?? offerings?.current ?? null
    if (defaultOffering) {
      await PurchasesUI.presentPaywall({ offering: defaultOffering })
    } else {
      await PurchasesUI.presentPaywall()
    }
    await refreshCustomerInfo()
  }, [offerings, refreshCustomerInfo])

  const presentCustomerCenter = useCallback(async () => {
    await PurchasesUI.presentCustomerCenter()
    await refreshCustomerInfo()
  }, [refreshCustomerInfo])

  useEffect(() => {
    if (!isConfigured || !revenueCatApiKey) return
    if (Platform.OS === 'web') return

    try {
      Purchases.configure({ apiKey: revenueCatApiKey })
      setIsReady(true)
    } catch (error) {
      reportError({
        code: 'billing_init_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'BillingProvider',
          action: 'configure',
        }),
      })
      return
    }

    refreshOfferings().catch((error) => {
      reportWarning({
        code: 'billing_init_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'BillingProvider',
          action: 'offerings',
        }),
      })
    })

    refreshCustomerInfo().catch((error) => {
      reportWarning({
        code: 'billing_init_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'BillingProvider',
          action: 'customer_info',
        }),
      })
    })

    const listener = (info: CustomerInfo) => {
      setCustomerInfo(info)
    }

    Purchases.addCustomerInfoUpdateListener(listener)

    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener)
    }
  }, [
    isConfigured,
    refreshCustomerInfo,
    refreshOfferings,
    reportError,
    reportWarning,
    revenueCatApiKey,
  ])

  useEffect(() => {
    if (!isReady) return

    const run = async () => {
      if (user?.id) {
        await Purchases.logIn(user.id)
        return
      }
      const appUserId = await Purchases.getAppUserID()
      if (isAnonymousAppUserId(appUserId)) return
      await Purchases.logOut()
    }

    run().catch((error) => {
      reportWarning({
        code: 'billing_init_failed',
        cause: error,
        context: createErrorContext({
          feature: 'billing',
          screen: 'BillingProvider',
          action: 'identity',
        }),
      })
    })
  }, [isReady, reportWarning, user?.id])

  const value = useMemo(
    () => ({
      customerInfo,
      offerings,
      monthlyPackage,
      yearlyPackage,
      isConfigured,
      isReady,
      isPro,
      purchasePackage,
      restorePurchases,
      refreshCustomerInfo,
      presentPaywall,
      presentCustomerCenter,
    }),
    [
      customerInfo,
      offerings,
      monthlyPackage,
      yearlyPackage,
      isConfigured,
      isReady,
      isPro,
      purchasePackage,
      restorePurchases,
      refreshCustomerInfo,
      presentPaywall,
      presentCustomerCenter,
    ],
  )

  return <BillingContext.Provider value={value}>{children}</BillingContext.Provider>
}

export const useBilling = () => {
  const ctx = useContext(BillingContext)
  if (!ctx) {
    throw new Error('useBilling must be used within BillingProvider')
  }
  return ctx
}
