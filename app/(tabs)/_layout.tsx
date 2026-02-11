import { CustomTabBar } from '@/components/ui/CustomTabBar'
import { MaterialTopTabs } from '@/components/ui/MaterialTopTabs'
import { Ionicons } from '@expo/vector-icons'
import { Redirect } from 'expo-router'
import { View } from 'react-native'

import { IllustrationLoader } from '@/components/ui/Loader/IllustrationLoader'
import { useSupabase } from '@/providers/SupabaseProvider'

export default function TabLayout() {
  const { session, initialized } = useSupabase()

  if (!initialized) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F0F0F0]">
        <IllustrationLoader />
      </View>
    )
  }

  if (!session) {
    return <Redirect href="/" />
  }

  return (
    <MaterialTopTabs
      tabBarPosition="bottom"
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        swipeEnabled: false,
        animationEnabled: true,
        sceneStyle: { backgroundColor: '#F0F0F0' },
      }}
    >
      <MaterialTopTabs.Screen
        name="recipes"
        options={{
          title: 'Recipes',
          tabBarIcon: ({ color }) => <Ionicons name="restaurant" size={24} color={color} />,
        }}
      />
      <MaterialTopTabs.Screen
        name="add"
        options={{
          title: 'Add',
          tabBarIcon: ({ color }) => <Ionicons name="add-circle" size={28} color={color} />,
        }}
      />
      <MaterialTopTabs.Screen
        name="planner"
        options={{
          title: 'Planner',
          tabBarIcon: ({ color }) => <Ionicons name="calendar" size={24} color={color} />,
        }}
      />

      <MaterialTopTabs.Screen
        name="shopping-list"
        options={{
          title: 'Shopping',
          tabBarIcon: ({ color }) => (
            <Ionicons name="cart" size={28} color={color} style={{ marginTop: 2 }} />
          ),
        }}
      />
    </MaterialTopTabs>
  )
}
