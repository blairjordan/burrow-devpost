import { Ionicons } from '@expo/vector-icons'
import { Image, Modal, Pressable, Text, View } from 'react-native'

type ShareRecipeModalProps = {
  visible: boolean
  onClose: () => void
  onCopyLink: () => void
  onSendWhatsApp: () => void
  copied?: boolean
  recipe: {
    title: string
    cookTime: string
    servings: string
    imageUrl: string
  }
  isLoading?: boolean
}

export const ShareRecipeModal = ({
  visible,
  onClose,
  onCopyLink,
  onSendWhatsApp,
  copied = false,
  recipe,
  isLoading,
}: ShareRecipeModalProps) => {
  const disabledClass = isLoading ? 'opacity-60' : ''
  const disabled = Boolean(isLoading)
  const metadata = [recipe.cookTime, recipe.servings].map((value) => value.trim()).filter(Boolean)

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/40 px-5">
        <Pressable className="absolute inset-0" onPress={onClose} />
        <View className="w-full max-w-[360px] rounded-3xl bg-[#FFFAEB]">
          <View className="flex-row items-center justify-between border-b border-[#E6D6C7] px-5 py-4">
            <View className="flex-1 flex-row items-center pr-3">
              <View className="mr-3 h-9 w-9 items-center justify-center rounded-full bg-[#FDF2DA]">
                <Ionicons name="share-social" size={18} color="#B84B30" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-base font-semibold text-[#3B2A26]" numberOfLines={1}>
                  Share Recipe
                </Text>
                <Text className="text-xs text-[#9F8B86]" numberOfLines={1}>
                  {recipe.title}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} hitSlop={12}>
              <Ionicons name="close" size={22} color="#9F8B86" />
            </Pressable>
          </View>

          <View className="px-5 py-4">
            <View className="overflow-hidden rounded-2xl border border-[#E6D6C7] bg-[#FDF2DA]">
              {recipe.imageUrl ? (
                <Image
                  source={{ uri: recipe.imageUrl }}
                  style={{ height: 120, width: '100%' }}
                  resizeMode="cover"
                />
              ) : (
                <View className="h-[120px] items-center justify-center bg-[#E6D6C7]">
                  <Ionicons name="restaurant-outline" size={32} color="#9F8B86" />
                </View>
              )}
              <View className="px-4 py-3">
                <Text className="text-base font-semibold text-[#3B2A26]" numberOfLines={2}>
                  {recipe.title}
                </Text>
                {metadata.length ? (
                  <Text className="mt-1 text-xs text-[#9F8B86]">{metadata.join(' · ')}</Text>
                ) : null}
              </View>
            </View>

            <Pressable
              onPress={onCopyLink}
              disabled={disabled}
              className={`mt-4 flex-row items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3 ${disabledClass}`}
            >
              <View className="mr-3 h-9 w-9 items-center justify-center rounded-full bg-[#FDF2DA]">
                <Ionicons name={copied ? 'checkmark' : 'link'} size={18} color="#9F8B86" />
              </View>
              <View>
                <Text className="text-sm font-semibold text-[#3B2A26]">
                  {copied ? 'Link copied!' : 'Copy link'}
                </Text>
                <Text className="mt-0.5 text-xs text-[#9F8B86]">
                  {copied ? 'Ready to share.' : 'Share the recipe URL'}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={onSendWhatsApp}
              disabled={disabled}
              className={`mt-3 flex-row items-center rounded-2xl border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-3 ${disabledClass}`}
            >
              <View className="mr-3 h-9 w-9 items-center justify-center rounded-full bg-[#FDF2DA]">
                <Ionicons name="logo-whatsapp" size={18} color="#9F8B86" />
              </View>
              <View>
                <Text className="text-sm font-semibold text-[#3B2A26]">Share via WhatsApp</Text>
                <Text className="mt-0.5 text-xs text-[#9F8B86]">Send to a WhatsApp chat</Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}
