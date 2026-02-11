import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Card } from '@/components/ui/Card'

import { AuthForm } from './AuthForm'

// Peeking badger overlay: these values keep the PNG cut-line aligned to the card top edge.
const CARD_TOP_PADDING = 40
const BADGER_ASSET_HEIGHT = 428
const BADGER_CUT_LINE_Y = 263
const BADGER_IMAGE_WIDTH = 150
const BADGER_IMAGE_HEIGHT = 82

export const AuthScreen = () => (
  <SafeAreaView className="flex-1 bg-[#F0F0F0]">
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="flex-grow justify-center px-4 py-10"
      >
        <View style={styles.formContainer}>
          <Card>
            <AuthForm />
          </Card>
          <View pointerEvents="none" style={styles.badgerOverlay}>
            <Image
              source={require('../../assets/images/badger-peeking.png')}
              style={styles.badgerImage}
              resizeMode="contain"
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
)

const styles = StyleSheet.create({
  formContainer: {
    position: 'relative',
    paddingTop: CARD_TOP_PADDING,
  },
  badgerOverlay: {
    position: 'absolute',
    right: 24,
    top: CARD_TOP_PADDING - BADGER_IMAGE_HEIGHT * (BADGER_CUT_LINE_Y / BADGER_ASSET_HEIGHT),
  },
  badgerImage: {
    width: BADGER_IMAGE_WIDTH,
    height: BADGER_IMAGE_HEIGHT,
  },
})
