import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import NetInfo from '@react-native-community/netinfo'
import Pdf from 'react-native-pdf'
import Video from 'react-native-video'
import { fetchContentDetail, logAccess } from '../api/contentApi'
import { enqueueAccessLog, flushAccessLogQueue } from '../services/offlineQueue'
import {
  downloadForOffline,
  getLocalPath,
} from '../services/offlineStorage'

const COMPLETION_THRESHOLD = 95

/**
 * Viewer with watermark overlay (PDF), no forward scrub (video), progress logging every 10s.
 */
export default function ContentViewerScreen({ route }) {
  const { id, title } = route.params
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [completed, setCompleted] = useState(false)
  const [downloadPct, setDownloadPct] = useState(null)
  const [localUri, setLocalUri] = useState(null)
  const maxProgress = useRef(0)
  const videoRef = useRef(null)

  useEffect(() => {
    flushAccessLogQueue()
    ;(async () => {
      const offline = await getLocalPath(id)
      if (offline) {
        setLocalUri(offline)
        setLoading(false)
        return
      }
      const net = await NetInfo.fetch()
      if (!net.isConnected) {
        Alert.alert('Offline', 'Not available offline')
        setLoading(false)
        return
      }
      const data = await fetchContentDetail(id)
      setDetail(data)
      setLoading(false)
    })()
  }, [id])

  const postLog = async (body) => {
    const net = await NetInfo.fetch()
    if (!net.isConnected) {
      await enqueueAccessLog(id, body)
      return
    }
    try {
      await logAccess(id, body)
    } catch {
      await enqueueAccessLog(id, body)
    }
  }

  useEffect(() => {
    if (!detail) return
    postLog({ action: 'viewed' })
    const interval = setInterval(() => {
      if (detail.file_type === 'video' && maxProgress.current > 0) {
        postLog({
          action: maxProgress.current >= COMPLETION_THRESHOLD ? 'completed' : 'viewed',
          progress_percent: maxProgress.current,
        })
        if (maxProgress.current >= COMPLETION_THRESHOLD) setCompleted(true)
      }
    }, 10000)
    return () => clearInterval(interval)
  }, [detail])

  const onVideoProgress = (data) => {
    const pct = (data.currentTime / data.seekableDuration) * 100
    if (Number.isFinite(pct) && pct > maxProgress.current) {
      maxProgress.current = pct
    }
  }

  const onDownload = async () => {
    if (!detail?.signed_url) return
    setDownloadPct(0)
    await downloadForOffline(id, detail.signed_url, title, setDownloadPct)
    setLocalUri(await getLocalPath(id))
    setDownloadPct(null)
    await postLog({ action: 'downloaded' })
  }

  const mediaSource = localUri
    ? { uri: localUri }
    : detail?.signed_url
      ? { uri: detail.signed_url }
      : null

  if (loading) return <ActivityIndicator color="#00aeef" style={{ marginTop: 48 }} />

  const watermarkText = detail?.watermark_text ?? ''

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {completed && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Completed</Text>
        </View>
      )}
      {detail?.file_type === 'pdf' && mediaSource && (
        <View style={styles.mediaBox}>
          <Pdf source={mediaSource} style={styles.pdf} trustAllCerts={false} />
          {detail.watermark && (
            <View style={styles.watermarkWrap} pointerEvents="none">
              <Text style={styles.watermark}>{watermarkText}</Text>
            </View>
          )}
        </View>
      )}
      {detail?.file_type === 'video' && mediaSource && (
        <Video
          ref={videoRef}
          source={mediaSource}
          style={styles.video}
          controls
          resizeMode="contain"
          onProgress={onVideoProgress}
          onSeek={(data) => {
            const target = (data.seekTime / data.seekableDuration) * 100
            if (target > maxProgress.current + 2) {
              videoRef.current?.seek((maxProgress.current / 100) * data.seekableDuration)
            }
          }}
        />
      )}
      {detail?.file_type === 'audio' && mediaSource && (
        <Video source={mediaSource} audioOnly style={{ height: 48 }} controls />
      )}
      <TouchableOpacity style={styles.downloadBtn} onPress={onDownload}>
        <Text style={styles.downloadText}>
          {downloadPct != null ? `Downloading ${downloadPct}%` : 'Download for Offline'}
        </Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b0f19', padding: 12 },
  title: { color: '#f5f7f8', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#10b981',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  mediaBox: { flex: 1, position: 'relative' },
  pdf: { flex: 1, backgroundColor: '#121826' },
  watermarkWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '-35deg' }],
  },
  watermark: { color: 'rgba(255,255,255,0.15)', fontSize: 22, fontWeight: '700' },
  video: { flex: 1, backgroundColor: '#000' },
  downloadBtn: {
    marginTop: 12,
    backgroundColor: '#00aeef',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  downloadText: { color: '#fff', fontWeight: '600' },
})
