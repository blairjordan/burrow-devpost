import { useCallback, useSyncExternalStore } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

type ShoppingListPreferences = {
  hidePurchased: boolean
}

type Listener = () => void

const DEFAULT_PREFERENCES: ShoppingListPreferences = {
  hidePurchased: true,
}

const STORAGE_KEY = 'shopping_list_preferences'

const createPreferencesStore = () => {
  let preferences = DEFAULT_PREFERENCES
  const listeners = new Set<Listener>()

  const notify = () => {
    listeners.forEach((listener) => listener())
  }

  return {
    getPreferences: () => preferences,
    subscribe: (listener: Listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    setPreferences: (next: ShoppingListPreferences) => {
      preferences = next
      notify()
    },
  }
}

const preferencesStore = createPreferencesStore()

const loadPreferences = async () => {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY)
    if (!stored) return
    const parsed = JSON.parse(stored) as Partial<ShoppingListPreferences>
    if (typeof parsed.hidePurchased === 'boolean') {
      preferencesStore.setPreferences({
        ...DEFAULT_PREFERENCES,
        hidePurchased: parsed.hidePurchased,
      })
    }
  } catch {
    return
  }
}

void loadPreferences()

export const useShoppingListPreferences = () => {
  const preferences = useSyncExternalStore(
    preferencesStore.subscribe,
    preferencesStore.getPreferences,
    preferencesStore.getPreferences,
  )

  const setHidePurchased = useCallback((hidePurchased: boolean) => {
    const current = preferencesStore.getPreferences()
    const next = { ...current, hidePurchased }
    preferencesStore.setPreferences(next)
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }, [])

  return {
    hidePurchased: preferences.hidePurchased,
    setHidePurchased,
  }
}
