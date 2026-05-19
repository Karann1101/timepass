import { useCallback, useEffect, useState } from 'react'
import {
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import * as FileSystem from 'expo-file-system'
import { getOfflineIndex, removeOffline } from '../services/offlineStorage'

/**
 * Lists downloaded content with storage usage bar.
 */
export default function OfflineContentScreen() {
  const [entries, setEntries] = useState([])
  const [storageUsed, setStorageUsed] = useState(0)
  const [storageTotal, setStorageTotal] = useState(1)

  const refresh = useCallback(async () => {
    const index = await getOfflineIndex()
    setEntries(Object.values(index))
    const free = await FileSystem.getFreeDiskStorageAsync()
    const total = await FileSystem.getTotalDiskCapacityAsync()
    setStorageTotal(total)
    setStorageUsed(total - free)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const usedPct = Math.min(100, Math.round((storageUsed / storageTotal) * 100))

  return (
    <View style={{ flex: 1, backgroundColor: '#0b0f19', padding: 16 }}>
      <Text style={{ color: '#f5f7f8', fontSize: 18, fontWeight: '600' }}>Offline Library</Text>
      <View style={{ marginVertical: 16 }}>
        <Text style={{ color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>
          Storage {usedPct}% used
        </Text>
        <View style={{ height: 8, backgroundColor: '#1e293b', borderRadius: 4 }}>
          <View
            style={{
              width: `${usedPct}%`,
              height: 8,
              backgroundColor: '#00aeef',
              borderRadius: 4,
            }}
          />
        </View>
      </View>
      <FlatList
        data={entries}
        keyExtractor={(item) => String(item.contentId)}
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: '#121826',
              padding: 14,
              borderRadius: 10,
              marginBottom: 8,
              borderWidth: 1,
              borderColor: '#1e293b',
            }}
          >
            <Text style={{ color: '#f5f7f8', fontWeight: '600' }}>{item.title}</Text>
            <Text style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>
              {item.fileSizeMb?.toFixed(1)} MB · Last opened{' '}
              {new Date(item.lastAccessedAt).toLocaleDateString()}
            </Text>
            <TouchableOpacity
              onPress={async () => {
                await removeOffline(item.contentId)
                refresh()
              }}
              style={{ marginTop: 10 }}
            >
              <Text style={{ color: '#ef4444', fontSize: 13 }}>Delete from Device</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <Text style={{ color: '#64748b', textAlign: 'center', marginTop: 24 }}>
            No offline downloads yet.
          </Text>
        }
      />
    </View>
  )
}
