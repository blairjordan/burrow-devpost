import { Pressable } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

type BackButtonVariant = 'arrow' | 'close'

export const BackButton = ({
  variant = 'arrow',
  fallbackRoute,
  onPress,
}: {
  variant?: BackButtonVariant
  fallbackRoute?: string
  onPress?: () => void
}) => {
  const router = useRouter()

  const handlePress = () => {
    if (onPress) {
      onPress()
      return
    }
    if (router.canGoBack()) {
      router.back()
    } else if (fallbackRoute) {
      router.replace(fallbackRoute as never)
    }
  }

  const iconName = variant === 'close' ? 'close' : 'chevron-back'

  return (
    <Pressable onPress={handlePress} hitSlop={12} className="active:opacity-70">
      <Ionicons name={iconName} size={28} color="#3B2A26" />
    </Pressable>
  )
}
