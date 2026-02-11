import { Text, View } from 'react-native'

export const FriendsScreen = () => {
  return (
    <View className="flex-1 bg-[#F0F0F0] px-5 pt-6">
      <Text className="text-xs uppercase tracking-[2px] text-[#9F8B86]">Community</Text>
      <Text className="mt-2 text-4xl text-[#3B2A26]" style={{ fontFamily: 'Bebas Neue' }}>
        Friends
      </Text>
      <View className="mt-8 rounded-3xl border border-[#E6D6C7] bg-[#F0F0F0] p-6">
        <Text className="text-base text-[#3B2A26]">Friends will show up here.</Text>
        <Text className="mt-2 text-sm text-[#9F8B86]">
          External profiles stay in the data layer while we rebuild the UI.
        </Text>
      </View>
    </View>
  )
}
