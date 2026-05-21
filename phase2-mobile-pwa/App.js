import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useEffect } from 'react'
import ContentCatalogScreen from './src/screens/ContentCatalogScreen'
import ContentViewerScreen from './src/screens/ContentViewerScreen'
import OfflineContentScreen from './src/screens/OfflineContentScreen'
import { startOfflineSyncListener } from './src/services/offlineQueue'
import { PwaProvider } from './src/services/PwaContext'

const Stack = createNativeStackNavigator()

export default function App() {
  useEffect(() => {
    const unsub = startOfflineSyncListener()
    return () => unsub()
  }, [])

  return (
    <PwaProvider>
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#0B111E' },
          headerTintColor: '#f5f7f8',
        }}
      >
        <Stack.Screen name="Catalog" component={ContentCatalogScreen} options={{ title: 'Content Library' }} />
        <Stack.Screen name="ContentViewer" component={ContentViewerScreen} />
        <Stack.Screen name="Offline" component={OfflineContentScreen} options={{ title: 'Offline' }} />
      </Stack.Navigator>
    </NavigationContainer>
    </PwaProvider>
  )
}
