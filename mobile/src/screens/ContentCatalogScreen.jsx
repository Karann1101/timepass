import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { fetchCatalog } from '../api/contentApi'
import { getOfflineIndex } from '../services/offlineStorage'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pdf', label: 'PDFs' },
  { key: 'video', label: 'Videos' },
  { key: 'audio', label: 'Audio' },
]

/**
 * Trainee catalog — released, non-expired content only (enforced server-side).
 */
export default function ContentCatalogScreen({ navigation }) {
  const [tab, setTab] = useState('all')
  const [items, setItems] = useState([])
  const [offlineIds, setOfflineIds] = useState({})
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    const params = tab === 'all' ? {} : { file_type: tab }
    const data = await fetchCatalog(params)
    setItems(data.items ?? [])
    const index = await getOfflineIndex()
    setOfflineIds(Object.fromEntries(Object.keys(index).map((k) => [k, true])))
  }, [tab])

  useEffect(() => {
    setLoading(true)
    load().finally(() => setLoading(false))
  }, [load])

  const onRefresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const completionLabel = (item) => {
    if (item.completion_status) return item.completion_status
    return 'Not Started'
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#0b0f19' }}>
      <View style={{ flexDirection: 'row', padding: 12, gap: 8 }}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 20,
              backgroundColor: tab === t.key ? '#00aeef' : '#1e293b',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 13 }}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {loading ? (
        <ActivityIndicator color="#00aeef" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ padding: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => navigation.navigate('ContentViewer', { id: item.id, title: item.title })}
              style={{
                backgroundColor: '#121826',
                borderRadius: 12,
                padding: 14,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: '#1e293b',
              }}
            >
              <Text style={{ color: '#f5f7f8', fontWeight: '600', fontSize: 16 }}>{item.title}</Text>
              <View style={{ flexDirection: 'row', marginTop: 8, gap: 8 }}>
                <Text style={{ color: '#94a3b8', fontSize: 11 }}>{item.language?.toUpperCase()}</Text>
                <Text style={{ color: '#00aeef', fontSize: 11 }}>{item.content_tag}</Text>
                {offlineIds[item.id] && (
                  <Text style={{ color: '#10b981', fontSize: 11 }}>Offline</Text>
                )}
              </View>
              <Text style={{ color: '#64748b', fontSize: 12, marginTop: 6 }}>
                {completionLabel(item)}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  )
}
