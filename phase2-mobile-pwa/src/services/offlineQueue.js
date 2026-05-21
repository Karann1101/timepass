/**
 * Queue access logs when offline; sync on reconnect (NetInfo).
 */
import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'
import { logAccess } from '../api/contentApi'

const QUEUE_KEY = 'content_access_log_queue'

/** @typedef {{ contentId: number, body: object }} QueuedLog */

/**
 * Append a log entry to the local queue.
 * @param {number} contentId
 * @param {object} body
 */
export async function enqueueAccessLog(contentId, body) {
  const raw = await AsyncStorage.getItem(QUEUE_KEY)
  const queue = raw ? JSON.parse(raw) : []
  queue.push({ contentId, body, queuedAt: Date.now() })
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
}

/**
 * Flush queued logs to POST /api/content/{id}/log when online.
 */
export async function flushAccessLogQueue() {
  const state = await NetInfo.fetch()
  if (!state.isConnected) return

  const raw = await AsyncStorage.getItem(QUEUE_KEY)
  if (!raw) return
  const queue = JSON.parse(raw)
  const remaining = []

  for (const item of queue) {
    try {
      await logAccess(item.contentId, item.body)
    } catch {
      remaining.push(item)
    }
  }
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining))
}

/**
 * Register NetInfo listener to sync queue on reconnect.
 */
export function startOfflineSyncListener() {
  return NetInfo.addEventListener((state) => {
    if (state.isConnected) flushAccessLogQueue()
  })
}
