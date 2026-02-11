import { Stack } from 'expo-router'
import { FiltersScreen } from '@/features/filters/FiltersScreen'

export default function FiltersRoute() {
  return (
    <>
      <Stack.Screen
        options={{
          presentation: 'formSheet',
          gestureEnabled: true,
          sheetAllowedDetents: [0.9],
          sheetInitialDetentIndex: 0,
          sheetGrabberVisible: true,
          sheetCornerRadius: 24,
          sheetExpandsWhenScrolledToEdge: false,
        }}
      />
      <FiltersScreen />
    </>
  )
}
