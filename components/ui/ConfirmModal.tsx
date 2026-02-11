import { Modal, Pressable, Text, View } from 'react-native'

type ConfirmModalProps = {
  visible: boolean
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel: () => void
  isDestructive?: boolean
}

export const ConfirmModal = ({
  visible,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  isDestructive = false,
}: ConfirmModalProps) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable className="flex-1 items-center justify-center bg-black/50 px-8" onPress={onCancel}>
        <Pressable className="w-full overflow-hidden rounded-2xl bg-[#FFFAEB]">
          <View className="items-center px-4 py-6">
            <Text className="text-center text-base font-medium text-[#3B2A26]">{title}</Text>
            {description && (
              <Text className="mt-2 text-center text-base text-[#9F8B86]">{description}</Text>
            )}
          </View>
          <View className="flex-row border-t border-[#E6D6C7]">
            <Pressable
              className="flex-1 items-center justify-center py-4 active:bg-[#F0F0F0]"
              onPress={onCancel}
            >
              <Text className="text-base font-semibold text-[#B84B30]">{cancelText}</Text>
            </Pressable>
            <View className="w-[1px] bg-[#E6D6C7]" />
            <Pressable
              className="flex-1 items-center justify-center py-4 active:bg-[#F0F0F0]"
              onPress={onConfirm}
            >
              <Text
                className={`text-base font-semibold ${
                  isDestructive ? 'text-[#B84B30]' : 'text-[#B84B30]'
                }`}
              >
                {confirmText}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
