import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { Pressable, Text, View } from 'react-native'

import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'

export const ProfileImagePickerCard = ({
  title,
  imageUrl,
  onPress,
  isBusy = false,
  actionLabel,
  placeholderIcon = 'person',
  imageClassName = 'h-52 w-52',
  className,
  titleClassName,
}: {
  title: string
  imageUrl?: string | null
  onPress: () => void
  isBusy?: boolean
  actionLabel?: string
  placeholderIcon?: keyof typeof Ionicons.glyphMap
  imageClassName?: string
  className?: string
  titleClassName?: string
}) => {
  const label = actionLabel ?? (imageUrl ? 'Change photo' : 'Upload photo')

  return (
    <Card className={cn('bg-[#FFFAEB]', className)}>
      <View className="gap-3">
        <Text className={cn('text-sm font-medium text-[#3B2A26]', titleClassName)}>{title}</Text>
        <View className="items-center">
          <View
            className={cn(
              'overflow-hidden rounded-3xl border border-[#E6D6C7] bg-[#FFFAEB]',
              imageClassName,
            )}
          >
            <Pressable
              onPress={onPress}
              disabled={isBusy}
              className={cn('h-full w-full', isBusy ? 'opacity-80' : 'active:opacity-90')}
            >
              {imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              ) : (
                <View className="h-full w-full items-center justify-center bg-[#F2E4DE]">
                  <Ionicons name={placeholderIcon} size={44} color="#B84B30" />
                </View>
              )}
            </Pressable>

            <Pressable
              onPress={onPress}
              disabled={isBusy}
              className={cn(
                'absolute bottom-0 left-0 right-0 items-center bg-black/40 py-3',
                isBusy ? 'opacity-70' : 'active:opacity-90',
              )}
            >
              <Text className="text-sm font-semibold text-white">{label}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Card>
  )
}
