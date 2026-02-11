import { Stack } from 'expo-router'

import { ShoppingListOptionsScreen } from '@/features/shopping-list/ShoppingListOptionsScreen'

export default function ShoppingListOptionsRoute() {
  return (
    <>
      <Stack.Screen
        options={{
          presentation: 'formSheet',
          gestureEnabled: true,
          sheetAllowedDetents: [0.34],
          sheetInitialDetentIndex: 0,
          sheetGrabberVisible: true,
          sheetCornerRadius: 24,
          sheetExpandsWhenScrolledToEdge: false,
        }}
      />
      <ShoppingListOptionsScreen />
    </>
  )
}
