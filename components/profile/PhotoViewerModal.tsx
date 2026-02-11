import { Modal, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'

import { ModalSafeAreaView } from '@/components/ui/ModalSafeAreaView'

export const PhotoViewerModal = ({
  visible,
  imageUrl,
  onClose,
  title,
}: {
  visible: boolean
  imageUrl: string | null
  onClose: () => void
  title?: string
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ModalSafeAreaView className="flex-1 bg-black">
        <View className="px-4 pb-3 pt-4">
          <View className="flex-row items-center justify-between">
            <Pressable onPress={onClose} hitSlop={10} className="p-2">
              <Ionicons name="close" size={26} color="white" />
            </Pressable>
            <Text className="text-base font-semibold text-white">{title ?? ''}</Text>
            <View className="w-10" />
          </View>
        </View>

        <Pressable className="flex-1" onPress={onClose}>
          <View className="flex-1 items-center justify-center px-4">
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                style={{ width: '100%', height: '100%' }}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            ) : null}
          </View>
        </Pressable>
      </ModalSafeAreaView>
    </Modal>
  )
}
