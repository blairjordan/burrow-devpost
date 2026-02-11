import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'

import { BackButton } from '@/components/ui/BackButton'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { impactHeavy } from '@/lib/haptics'
import { useMyProfile } from './hooks/useMyProfile'

export const EditNameScreen = () => {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { profile, updateDisplayNameMutation } = useMyProfile()
  const [draft, setDraft] = useState('')

  useEffect(() => {
    setDraft(profile?.display_name ?? '')
  }, [profile?.display_name])

  const isSame = draft.trim() === (profile?.display_name ?? '').trim()
  const isInvalid = !draft.trim()

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="px-5 pb-3 pt-4">
          <View className="flex-row items-center justify-between">
            <BackButton fallbackRoute="/settings/about" />
            <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
              Username
            </Text>
            <View className="w-6" />
          </View>
        </View>

        <View className="flex-1 px-5">
          <Card className="bg-[#FFFAEB]">
            <View className="gap-2">
              <Text className="text-sm text-[#9F8B86]">Display name</Text>
              <Input value={draft} onChangeText={setDraft} placeholder="Your name" />
              {isInvalid ? (
                <Text className="text-xs text-[#C2412D]">Display name is required.</Text>
              ) : null}
            </View>
          </Card>
        </View>

        <View
          className="border-t border-[#E6D6C7] px-5 pt-4"
          style={{ paddingBottom: 16 + insets.bottom }}
        >
          <Button
            onPress={() => {
              updateDisplayNameMutation.mutate(draft, {
                onSuccess: async () => {
                  await impactHeavy()
                  router.back()
                },
              })
            }}
            disabled={isInvalid || isSame || updateDisplayNameMutation.isPending}
            isLoading={updateDisplayNameMutation.isPending}
          >
            Update name
          </Button>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
