import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/lib/theme';
import { useI18n } from '@/lib/i18n';

type IconName = keyof typeof Ionicons.glyphMap;
function icon(name: IconName) {
  // Active tab gets a rounded blue pill behind the icon, like the client's active sidebar item.
  function TabIcon({ color, focused }: { color: import('react-native').ColorValue; size: number; focused: boolean }) {
    return (
      <View style={{ width: 58, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: focused ? colors.navyActive : 'transparent' }}>
        <Ionicons name={name} size={22} color={color as string} />
      </View>
    );
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Navy bar, white active tab, like the client's sidebar.
        tabBarActiveTintColor: '#FFFFFF',
        tabBarInactiveTintColor: colors.navyMuted,
        tabBarStyle: { backgroundColor: colors.navy, borderTopWidth: 0, height: 76 + insets.bottom, paddingTop: 8, paddingBottom: insets.bottom + 10, paddingHorizontal: 6 },
        tabBarItemStyle: { paddingVertical: 2 },
        tabBarIconStyle: { width: 58, height: 32 },
        tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.semibold, marginTop: 4 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('home'), tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="jobs" options={{ title: t('jobs'), tabBarIcon: icon('briefcase-outline') }} />
      <Tabs.Screen name="locum" options={{ title: t('locum'), tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="marketplace" options={{ title: t('market'), tabBarIcon: icon('storefront-outline') }} />
      <Tabs.Screen name="account" options={{ title: t('account'), tabBarIcon: icon('person-circle-outline') }} />
    </Tabs>
  );
}
