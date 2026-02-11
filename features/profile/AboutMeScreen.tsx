import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import { BackButton } from '@/components/ui/BackButton'
import { Card } from '@/components/ui/Card'
import { ProfileImagePickerCard } from '@/components/profile/ProfileImagePickerCard'
import { prepareImageUpload, pickImageFromLibrary } from '@/lib/imageProcessing'
import { createErrorContext } from '@/lib/errorContext'
import { useErrorReporter } from '@/providers/ErrorProvider'
import { useMyProfile } from './hooks/useMyProfile'

export const AboutMeScreen = () => {
  const router = useRouter()
  const [imageUploading, setImageUploading] = useState(false)
  const { profile, avatarUrl, invalidateProfile, supabase, user } = useMyProfile()
  const { reportError, reportWarning } = useErrorReporter()

  const handleChangeProfilePhoto = async () => {
    if (!user) {
      reportError({
        code: 'auth_required',
        cause: null,
        context: createErrorContext({
          feature: 'profile',
          screen: 'AboutMeScreen',
          action: 'change_photo',
        }),
      })
      return
    }
    if (imageUploading) return

    let asset: Awaited<ReturnType<typeof pickImageFromLibrary>> | null = null
    try {
      asset = await pickImageFromLibrary()
    } catch (error) {
      reportError({
        code: 'profile_photo_select_failed',
        cause: error,
        context: createErrorContext({
          feature: 'profile',
          screen: 'AboutMeScreen',
          action: 'select_photo',
        }),
      })
      return
    }

    if (!asset?.uri) return

    try {
      setImageUploading(true)

      const { bytes, contentType, extension } = await prepareImageUpload({
        asset,
      })
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from('profile-images')
        .upload(path, bytes, { contentType, upsert: false })
      if (uploadError) throw uploadError

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_path: path })
        .eq('id', user.id)
      if (updateError) throw updateError

      if (profile?.avatar_path && profile.avatar_path !== path) {
        try {
          await supabase.storage.from('profile-images').remove([profile.avatar_path])
        } catch (error) {
          reportWarning({
            code: 'profile_photo_cleanup_failed',
            cause: error,
            context: createErrorContext({
              feature: 'profile',
              screen: 'AboutMeScreen',
              action: 'cleanup_photo',
            }),
          })
        }
      }

      await invalidateProfile()
    } catch (error) {
      reportError({
        code: 'profile_photo_update_failed',
        cause: error,
        context: createErrorContext({
          feature: 'profile',
          screen: 'AboutMeScreen',
          action: 'change_photo',
        }),
      })
    } finally {
      setImageUploading(false)
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]">
      <View className="px-5 pb-3 pt-4">
        <View className="flex-row items-center justify-between">
          <BackButton fallbackRoute="/settings" />
          <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
            About me
          </Text>
          <View className="w-6" />
        </View>
      </View>

      <ScrollView contentContainerClassName="px-5 pb-10">
        <View className="gap-4">
          <ProfileImagePickerCard
            title="Profile photo"
            imageUrl={avatarUrl}
            onPress={() => void handleChangeProfilePhoto()}
            isBusy={imageUploading}
          />

          <Card className="bg-[#FFFAEB]">
            <Pressable
              onPress={() => router.push('/settings/edit-name')}
              className="flex-row items-center justify-between active:opacity-80"
            >
              <View>
                <Text className="text-sm text-[#9F8B86]">Username</Text>
                <Text className="text-base font-semibold text-[#3B2A26]">
                  {profile?.display_name?.trim() || 'Not set'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#9F8B86" />
            </Pressable>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
