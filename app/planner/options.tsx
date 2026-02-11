import { Stack } from 'expo-router'

import { PlannerOptionsScreen } from '@/features/meal-planner/PlannerOptionsScreen'

export default function PlannerOptionsRoute() {
  return (
    <>
      <Stack.Screen
        options={{
          presentation: 'formSheet',
          gestureEnabled: true,
          sheetAllowedDetents: [0.2],
          sheetInitialDetentIndex: 0,
          sheetGrabberVisible: true,
          sheetCornerRadius: 24,
          sheetExpandsWhenScrolledToEdge: false,
        }}
      />
      <PlannerOptionsScreen />
    </>
  )
}
