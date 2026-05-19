/**
 * Download content to app-private storage for offline viewing.
 */
import * as FileSystem from 'expo-file-system'
import AsyncStorage from '@react-native-async-storage/async-storage'

const INDEX_KEY = 'offline_content_index'

/**
 * @typedef {Object} OfflineEntry
 * @property {number} contentId
 * @property {string} localPath
 * @property {string} title
 * @property {number} fileSizeMb
 * @property {number} lastAccessedAt
 */

/**
 * Download remote signed URL to private document directory.
 * @param {number} contentId
 * @param {string} signedUrl
 * @param {string} title
 * @param {(pct: number) => void} [onProgress]
 */
export async function downloadForOffline(contentId, signedUrl, title, onProgress) {
  const dir = `${FileSystem.documentDirectory}offline/`
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true })
  const dest = `${dir}${contentId}.bin`

  const download = FileSystem.createDownloadResumable(
    signedUrl,
    dest,
    {},
    (p) => {
      if (onProgress && p.totalBytesExpectedToWrite) {
        onProgress(Math.round((p.totalBytesWritten / p.totalBytesExpectedToWrite) * 100))
      }
    },
  )
  const result = await download.downloadAsync()
  const info = await FileSystem.getInfoAsync(result.uri)

  const raw = await AsyncStorage.getItem(INDEX_KEY)
  const index = raw ? JSON.parse(raw) : {}
  index[contentId] = {
    contentId,
    localPath: result.uri,
    title,
    fileSizeMb: (info.size ?? 0) / (1024 * 1024),
    lastAccessedAt: Date.now(),
  }
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(index))
  return index[contentId]
}

/** @returns {Record<string, OfflineEntry>} */
export async function getOfflineIndex() {
  const raw = await AsyncStorage.getItem(INDEX_KEY)
  return raw ? JSON.parse(raw) : {}
}

export async function removeOffline(contentId) {
  const index = await getOfflineIndex()
  const entry = index[contentId]
  if (entry?.localPath) {
    await FileSystem.deleteAsync(entry.localPath, { idempotent: true })
  }
  delete index[contentId]
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(index))
}

export async function getLocalPath(contentId) {
  const index = await getOfflineIndex()
  return index[contentId]?.localPath ?? null
}
