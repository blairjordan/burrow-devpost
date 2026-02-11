import { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs'
import { Platform, Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type CustomTabBarProps = MaterialTopTabBarProps

export function CustomTabBar({ state, descriptors, navigation }: CustomTabBarProps) {
  const { bottom } = useSafeAreaInsets()
  const extraBottom = Platform.OS === 'ios' ? 0 : 6
  const baseBottom = Platform.OS === 'ios' ? Math.max(0, bottom - 10) : bottom
  const activeColor = '#B84B30'
  const inactiveColor = '#796C64'

  return (
    <View
      style={{
        backgroundColor: '#FFFAEB',
        borderTopColor: '#E6D6C7',
        borderTopWidth: 1,
        paddingTop: 6,
        paddingBottom: baseBottom + extraBottom,
        flexDirection: 'row',
        shadowOpacity: 0,
        elevation: 0,
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key]
        const label = options.title || route.name
        const isFocused = state.index === index

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          })

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name)
          }
        }

        const color = isFocused ? activeColor : inactiveColor

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                position: 'relative',
                height: 30,
                width: 30,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {options.tabBarIcon && options.tabBarIcon({ color, focused: isFocused })}
            </View>
            <Text
              style={{
                color,
                fontSize: 12,
                lineHeight: 14,
                height: 14,
                marginTop: 4,
                fontWeight: '600',
                textAlign: 'center',
                includeFontPadding: false,
                userSelect: 'none',
              }}
            >
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
