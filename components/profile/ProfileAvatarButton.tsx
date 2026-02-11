import { Pressable, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

export const ProfileAvatarButton = () => {
  const router = useRouter()

  return (
    <Pressable onPress={() => router.push('/settings')} hitSlop={8}>
      <View className="h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#E6D6C7] bg-[#FFFAEB]">
        <Ionicons name="person" size={18} color="#B84B30" />
      </View>
    </Pressable>
  )
}
