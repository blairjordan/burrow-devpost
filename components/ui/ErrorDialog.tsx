import { Image, Modal, Text, View } from 'react-native'

import { Button } from '@/components/ui/Button'

type ErrorDialogProps = {
  visible: boolean
  title: string
  message: string
  actionLabel?: string
  onDismiss: () => void
}

export const ErrorDialog = ({
  visible,
  title,
  message,
  actionLabel = 'OK',
  onDismiss,
}: ErrorDialogProps) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <View className="w-full max-w-[360px] rounded-3xl bg-[#FFFAEB] px-6 py-6">
          <View className="items-center">
            <Image
              source={require('../../assets/images/sad-badger.png')}
              className="h-72 w-72"
              resizeMode="contain"
              accessibilityLabel="Error illustration"
            />
            <Text className="mt-4 text-center text-base font-semibold text-[#3B2A26]">{title}</Text>
            <Text className="mt-2 text-center text-sm text-[#9F8B86]">{message}</Text>
          </View>
          <View className="mt-6">
            <Button onPress={onDismiss} variant="primary">
              {actionLabel}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}
