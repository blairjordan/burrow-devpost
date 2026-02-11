import { useMemo, useState } from 'react'
import { Image } from 'expo-image'
import { LayoutChangeEvent, Pressable, Text, View } from 'react-native'

import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { Spinner } from '@/components/ui/Spinner'
import { cn } from '@/lib/cn'

export const MAX_PROFILE_PHOTOS = 6

export type ProfilePhoto = {
  id: string
  path: string
  is_profile: boolean
}

export const ProfilePhotoGrid = ({
  images,
  getPublicUrl,
  editable = false,
  isBusy = false,
  max = MAX_PROFILE_PHOTOS,
  onAdd,
  onPressPhoto,
  onRemovePhoto,
  showEmptySlots = true,
}: {
  images: readonly ProfilePhoto[]
  getPublicUrl: (path: string) => string
  editable?: boolean
  isBusy?: boolean
  max?: number
  onAdd?: () => void
  onPressPhoto?: (photo: ProfilePhoto) => void
  onRemovePhoto?: (photo: ProfilePhoto) => void
  showEmptySlots?: boolean
}) => {
  const [containerWidth, setContainerWidth] = useState<number | null>(null)
  const [photoToDelete, setPhotoToDelete] = useState<ProfilePhoto | null>(null)
  const [loadingPhotos, setLoadingPhotos] = useState<Record<string, boolean>>({})

  const itemSize = useMemo(() => {
    const width = containerWidth ?? 280
    const columns = 3
    const padding = 4
    const size = Math.floor(width / columns)
    return Math.max(80, size - padding * 2)
  }, [containerWidth])

  const onLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width
    if (!width) return
    setContainerWidth(width)
  }

  const clamped = useMemo(() => images.slice(0, max), [images, max])
  const slots = showEmptySlots ? max : clamped.length
  const canPressPhoto = Boolean(onPressPhoto) && !isBusy

  return (
    <View onLayout={onLayout} className="flex-row flex-wrap">
      {Array.from({ length: slots }).map((_, idx) => {
        const photo = clamped[idx]
        if (!photo) {
          return (
            <View
              key={`empty-${idx}`}
              className="p-1"
              style={{ width: itemSize + 8, height: itemSize + 8 }}
            >
              <Pressable
                onPress={onAdd}
                disabled={!editable || isBusy || !onAdd}
                className={cn(
                  'h-full w-full items-center justify-center rounded-2xl border border-dashed border-[#E7DCCB] bg-[#FEFBF5]',
                  !editable || isBusy || !onAdd ? 'opacity-50' : 'active:opacity-80',
                )}
              >
                <Text className="text-2xl font-semibold text-[#4E8BFF]">+</Text>
              </Pressable>
            </View>
          )
        }

        const url = getPublicUrl(photo.path)
        const isLoading = loadingPhotos[photo.id]
        return (
          <View
            key={photo.id}
            className="p-1"
            style={{ width: itemSize + 8, height: itemSize + 8 }}
          >
            <View
              className={cn(
                'h-full w-full overflow-hidden rounded-2xl bg-[#FEFBF5]',
                photo.is_profile ? 'border-2 border-[#4E8BFF]' : 'border border-[#E7DCCB]',
              )}
            >
              <Pressable className="flex-1" onPress={() => canPressPhoto && onPressPhoto?.(photo)}>
                <Image
                  source={{ uri: url }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  onLoadStart={() =>
                    setLoadingPhotos((prev) =>
                      prev[photo.id] ? prev : { ...prev, [photo.id]: true },
                    )
                  }
                  onLoadEnd={() =>
                    setLoadingPhotos((prev) =>
                      !prev[photo.id] ? prev : { ...prev, [photo.id]: false },
                    )
                  }
                />
              </Pressable>

              {isLoading ? (
                <View className="absolute inset-0 items-center justify-center bg-white/70">
                  <Spinner />
                </View>
              ) : null}

              {editable && onRemovePhoto ? (
                <Pressable
                  hitSlop={10}
                  onPress={() => setPhotoToDelete(photo)}
                  disabled={isBusy}
                  className={cn(
                    'absolute bottom-2 right-2 z-10 h-7 w-7 items-center justify-center rounded-full border border-black/10 bg-white/85',
                    isBusy ? 'opacity-60' : 'active:opacity-80',
                  )}
                >
                  <Text className="text-base font-semibold text-[#1F1A14]">×</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )
      })}

      <ConfirmModal
        visible={!!photoToDelete}
        title="Are you sure you want to delete this photo?"
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive
        onConfirm={() => {
          if (photoToDelete) {
            onRemovePhoto?.(photoToDelete)
            setPhotoToDelete(null)
          }
        }}
        onCancel={() => setPhotoToDelete(null)}
      />
    </View>
  )
}
