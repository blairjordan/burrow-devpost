import { useEffect, useMemo, useState, type ComponentProps } from 'react'
import { Alert, FlatList, LayoutChangeEvent, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

import { BackButton } from '@/components/ui/BackButton'
import { useFollowingData, type ProfileLite } from './hooks/useFollowingData'

type TabKey = 'following' | 'followers'

const TabButton = ({
  label,
  isActive,
  onPress,
  onLayout,
}: {
  label: string
  isActive: boolean
  onPress: () => void
  onLayout?: (event: LayoutChangeEvent) => void
}) => {
  return (
    <Pressable onPress={onPress} onLayout={onLayout} className="flex-1 items-center">
      <View className="w-full items-center py-3">
        <Text
          className={isActive ? 'text-sm font-semibold text-[#3B2A26]' : 'text-sm text-[#9F8B86]'}
        >
          {label}
        </Text>
      </View>
      <View
        className={isActive ? 'h-[2px] w-full bg-[#B84B30]' : 'h-[2px] w-full bg-transparent'}
      />
    </Pressable>
  )
}

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '…'
  const first = parts[0]?.[0] ?? ''
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : ''
  return (first + second).toUpperCase()
}

const Avatar = ({ name, avatarUrl }: { name: string; avatarUrl: string | null }) => {
  return (
    <View className="h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-[#E6D6C7] bg-[#FFFAEB]">
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={{ width: 40, height: 40 }}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      ) : (
        <Text className="text-sm font-semibold text-[#B84B30]">{initials(name)}</Text>
      )}
    </View>
  )
}

const ActionPill = ({
  label,
  icon,
  onPress,
  disabled = false,
}: {
  label: string
  icon: ComponentProps<typeof Ionicons>['name']
  onPress: () => void
  disabled?: boolean
}) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={
        'flex-row items-center gap-2 rounded-full border border-[#E6D6C7] bg-[#FFFAEB] px-4 py-2' +
        (disabled ? ' opacity-60' : ' active:opacity-80')
      }
    >
      <Ionicons name={icon} size={16} color="#B84B30" />
      <Text className="text-xs font-semibold text-[#B84B30]">{label}</Text>
    </Pressable>
  )
}

const EmptyState = ({ title, subtitle }: { title: string; subtitle: string }) => (
  <View className="flex-1 items-center justify-center px-6">
    <Text className="text-base font-semibold text-[#3B2A26]">{title}</Text>
    <Text className="mt-2 text-sm text-[#9F8B86] text-center">{subtitle}</Text>
  </View>
)

export const FollowingScreen = () => {
  const [tab, setTab] = useState<TabKey>('following')
  const [tabWidth, setTabWidth] = useState(0)
  const underlineLeft = useSharedValue(0)
  const {
    followingEdgesQuery,
    followersEdgesQuery,
    followingProfilesQuery,
    followerProfilesQuery,
    unfollowMutation,
    pendingUserId,
    getAvatarUrl,
  } = useFollowingData()

  useEffect(() => {
    const tabIndex = tab === 'following' ? 0 : 1
    underlineLeft.value = withTiming(tabIndex * tabWidth, { duration: 200 })
  }, [tab, tabWidth, underlineLeft])

  const underlineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: underlineLeft.value }],
    width: tabWidth,
  }))

  const handleTabLayout = (event: LayoutChangeEvent) => {
    setTabWidth(event.nativeEvent.layout.width)
  }

  const mapProfiles = (profiles: ProfileLite[] | undefined) =>
    new Map((profiles ?? []).map((profile) => [profile.id, profile]))

  const followingMap = useMemo(
    () => mapProfiles(followingProfilesQuery.data),
    [followingProfilesQuery.data],
  )
  const followerMap = useMemo(
    () => mapProfiles(followerProfilesQuery.data),
    [followerProfilesQuery.data],
  )

  const rows = useMemo(() => {
    if (tab === 'following') {
      return (followingEdgesQuery.data ?? [])
        .map((edge) => {
          const profile = followingMap.get(edge.otherUserId)
          if (!profile) return null
          return {
            userId: profile.id,
            name: profile.display_name ?? 'Unknown',
            subtitle: 'Following',
            avatarPath: profile.avatar_path,
          }
        })
        .filter(Boolean)
    }

    return (followersEdgesQuery.data ?? [])
      .map((edge) => {
        const profile = followerMap.get(edge.otherUserId)
        if (!profile) return null
        return {
          userId: profile.id,
          name: profile.display_name ?? 'Unknown',
          subtitle: 'Follower',
          avatarPath: profile.avatar_path,
        }
      })
      .filter(Boolean)
  }, [tab, followingEdgesQuery.data, followersEdgesQuery.data, followingMap, followerMap])

  const emptyCopy = useMemo(() => {
    if (tab === 'following') {
      return {
        title: 'No following yet',
        subtitle: 'People you follow will show up here.',
      }
    }
    return {
      title: 'No followers yet',
      subtitle: "When people follow you, you'll see them here.",
    }
  }, [tab])

  return (
    <SafeAreaView className="flex-1 bg-[#F0F0F0]">
      <View className="px-5 pb-3 pt-4">
        <View className="flex-row items-center justify-between">
          <BackButton fallbackRoute="/settings" />
          <Text className="text-2xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
            Following
          </Text>
          <View className="w-6" />
        </View>
      </View>

      <View className="px-5">
        <View className="flex-row border-b border-[#E6D6C7] bg-[#F0F0F0] relative">
          <TabButton
            label="Following"
            isActive={tab === 'following'}
            onPress={() => setTab('following')}
            onLayout={handleTabLayout}
          />
          <TabButton
            label="Followers"
            isActive={tab === 'followers'}
            onPress={() => setTab('followers')}
          />
          <Animated.View
            style={underlineStyle}
            className="absolute bottom-0 left-0 h-[2px] bg-[#B84B30]"
          />
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(item) => item?.userId ?? ''}
        contentContainerStyle={
          rows.length ? { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 } : { flex: 1 }
        }
        renderItem={({ item }) => {
          if (!item) return null
          const avatarUrl = getAvatarUrl(item.avatarPath)
          const isRowPending = pendingUserId === item.userId

          return (
            <View className="border-b border-[#E6D6C7]">
              <View className="flex-row items-center justify-between py-3">
                <View className="flex-row items-center gap-3">
                  <Avatar name={item.name} avatarUrl={avatarUrl} />
                  <View>
                    <Text className="text-base font-semibold text-[#3B2A26]">{item.name}</Text>
                    <Text className="text-xs text-[#9F8B86]">{item.subtitle}</Text>
                  </View>
                </View>

                {tab === 'following' ? (
                  <ActionPill
                    label={isRowPending ? 'Working…' : 'Unfollow'}
                    icon="person-remove"
                    disabled={isRowPending}
                    onPress={() => {
                      Alert.alert('Unfollow', `Stop following ${item.name}?`, [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Unfollow',
                          style: 'destructive',
                          onPress: () => unfollowMutation.mutate(item.userId),
                        },
                      ])
                    }}
                  />
                ) : null}
              </View>
            </View>
          )
        }}
        ListEmptyComponent={<EmptyState title={emptyCopy.title} subtitle={emptyCopy.subtitle} />}
      />
    </SafeAreaView>
  )
}
