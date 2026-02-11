import * as FileSystem from 'expo-file-system'
import * as ImagePicker from 'expo-image-picker'
import * as ImageManipulator from 'expo-image-manipulator'

const BASE64_VALUE_LOOKUP = (() => {
  const table = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const decode = new Uint8Array(256)
  decode.fill(255)
  for (let i = 0; i < table.length; i++) decode[table.charCodeAt(i)] = i
  return decode
})()

const decodeBase64ToUint8Array = (input: string): Uint8Array => {
  const base64 = input
    .trim()
    .replace(/^data:[^;]+;base64,/, '')
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/')

  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  const outputLength = Math.max(0, Math.floor((base64.length * 3) / 4) - padding)
  const output = new Uint8Array(outputLength)

  let buffer = 0
  let bits = 0
  let index = 0

  for (let i = 0; i < base64.length; i++) {
    const code = base64.charCodeAt(i)
    if (code === 61) break
    const value = BASE64_VALUE_LOOKUP[code]
    if (value === 255) continue

    buffer = (buffer << 6) | value
    bits += 6

    if (bits >= 8) {
      bits -= 8
      output[index] = (buffer >> bits) & 0xff
      index++
      if (index >= outputLength) break
    }
  }

  return output
}

export const inferImageContentType = (asset: ImagePicker.ImagePickerAsset): string => {
  if (asset.mimeType) return asset.mimeType

  const nameOrUri = asset.fileName || asset.uri
  const ext = nameOrUri.split('?')[0].split('#')[0].split('.').pop()?.toLowerCase()
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  if (ext === 'heic') return 'image/heic'
  if (ext === 'heif') return 'image/heif'
  if (ext === 'jpeg' || ext === 'jpg') return 'image/jpeg'

  return 'image/jpeg'
}

export const contentTypeToExtension = (contentType: string): string => {
  const normalized = contentType.toLowerCase()
  if (normalized.includes('png')) return 'png'
  if (normalized.includes('webp')) return 'webp'
  if (normalized.includes('heic')) return 'heic'
  if (normalized.includes('heif')) return 'heif'
  return 'jpg'
}

export const getImageBytes = async (asset: ImagePicker.ImagePickerAsset): Promise<Uint8Array> => {
  if (asset.base64) {
    try {
      return decodeBase64ToUint8Array(asset.base64)
    } catch {}
  }

  try {
    const file = new FileSystem.File(asset.uri)
    const buffer = await file.arrayBuffer()
    return new Uint8Array(buffer)
  } catch {}

  const response = await fetch(asset.uri)
  const maybeArrayBuffer = (response as unknown as { arrayBuffer?: () => Promise<ArrayBuffer> })
    .arrayBuffer
  if (typeof maybeArrayBuffer === 'function') {
    return new Uint8Array(await maybeArrayBuffer.call(response))
  }

  const maybeBlob = (response as unknown as { blob?: () => Promise<Blob> }).blob
  if (typeof maybeBlob === 'function') {
    const blob = await maybeBlob.call(response)
    if (typeof blob.arrayBuffer === 'function') {
      return new Uint8Array(await blob.arrayBuffer())
    }
  }

  throw new Error('Unable to read image bytes.')
}

const normalizeImageAsset = async (options: {
  asset: ImagePicker.ImagePickerAsset
  compress: number
}) => {
  const { asset, compress } = options
  const contentType = inferImageContentType(asset)
  if (!contentType.includes('heic') && !contentType.includes('heif')) {
    return { asset, contentType }
  }

  const result = await ImageManipulator.manipulateAsync(asset.uri, [], {
    compress,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  })

  return {
    asset: {
      ...asset,
      uri: result.uri,
      fileName: asset.fileName?.replace(/\.(heic|heif)$/i, '.jpg') ?? asset.fileName,
      mimeType: 'image/jpeg',
      base64: result.base64,
    },
    contentType: 'image/jpeg',
  }
}

export const prepareImageUpload = async (options: {
  asset: ImagePicker.ImagePickerAsset
  compress?: number
}) => {
  const { asset, compress = 0.85 } = options
  const { asset: normalizedAsset, contentType } = await normalizeImageAsset({
    asset,
    compress,
  })
  const bytes = await getImageBytes(normalizedAsset)
  const extension = contentTypeToExtension(contentType)

  return {
    bytes,
    contentType,
    extension,
  }
}

export const pickImageFromLibrary = async (): Promise<ImagePicker.ImagePickerAsset | null> => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (status !== 'granted') {
    throw new Error('Please allow photo library access to choose an image.')
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: true,
    quality: 0.85,
    base64: true,
  })

  if (result.canceled) return null
  return result.assets?.[0] ?? null
}
