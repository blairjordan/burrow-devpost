import { Stack } from 'expo-router'

import { AIFillWeekScreen } from '@/features/meal-planner/AIFillWeekScreen'

export default function AIFillWeekRoute() {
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
      <AIFillWeekScreen />
    </>
  )
}
