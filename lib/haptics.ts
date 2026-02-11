import { Platform } from 'react-native'
import * as Haptics from 'expo-haptics'

const impact = async (style: Haptics.ImpactFeedbackStyle) => {
  if (Platform.OS === 'web') return
  try {
    await Haptics.impactAsync(style)
  } catch {
    // ignore haptics failures (unsupported devices, simulator, etc.)
  }
}

export const impactLight = async () => impact(Haptics.ImpactFeedbackStyle.Light)
export const impactMedium = async () => impact(Haptics.ImpactFeedbackStyle.Medium)
export const impactHeavy = async () => impact(Haptics.ImpactFeedbackStyle.Heavy)
