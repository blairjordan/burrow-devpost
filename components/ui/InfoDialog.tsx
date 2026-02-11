import { Ionicons } from '@expo/vector-icons'
import { Modal, Text, View } from 'react-native'

import { Button } from '@/components/ui/Button'

type InfoDialogProps = {
  visible: boolean
  title: string
  message?: string
  actionLabel?: string
  onDismiss: () => void
}

export const InfoDialog = ({
  visible,
  title,
  message,
  actionLabel = 'OK',
  onDismiss,
}: InfoDialogProps) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <View className="w-full max-w-[360px] rounded-3xl bg-white px-6 py-6">
          <View className="items-center">
            <View className="h-14 w-14 items-center justify-center rounded-full border border-[#B84B30] bg-[#FFF7E4]">
              <Ionicons name="information-circle" size={24} color="#B84B30" />
            </View>
            <Text className="mt-4 text-center text-base font-semibold text-[#3B2A26]">{title}</Text>
            {message ? (
              <Text className="mt-2 text-center text-sm text-[#9F8B86]">{message}</Text>
            ) : null}
          </View>
          <View className="mt-6">
            <Button onPress={onDismiss} variant="secondary">
              {actionLabel}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}
