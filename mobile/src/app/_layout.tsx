import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/lib/auth';
import { I18nProvider } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  // The splash screen stays up until the font is ready; if loading fails, fall back to the system font.
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerTintColor: colors.primary,
              headerTitleStyle: { color: colors.text, fontFamily: fonts.bold },
              headerBackTitle: 'Back',
              // Opaque header: on iOS 26 the default glass header lets content slide underneath it.
              headerTransparent: false,
              headerStyle: { backgroundColor: '#fff' },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Hospiojob' }} />
            <Stack.Screen name="login" options={{ title: 'Log in', presentation: 'modal' }} />
            <Stack.Screen name="register" options={{ title: 'Create account', presentation: 'modal' }} />
            <Stack.Screen name="jobs/[id]" options={{ title: 'Job details' }} />
            <Stack.Screen name="shifts/[id]" options={{ title: 'Shift details' }} />
            <Stack.Screen name="listings/[id]" options={{ title: 'Listing details' }} />
            <Stack.Screen name="seeker/profile" options={{ title: 'My profile' }} />
            <Stack.Screen name="seeker/applications" options={{ title: 'My applications' }} />
            <Stack.Screen name="seeker/saved" options={{ title: 'Saved jobs' }} />
            <Stack.Screen name="seeker/bookings" options={{ title: 'My locum shifts' }} />
            <Stack.Screen name="org" options={{ title: 'Organisation profile' }} />
            <Stack.Screen name="recruiter/jobs" options={{ title: 'My job posts' }} />
            <Stack.Screen name="recruiter/job-form" options={{ title: 'Job post' }} />
            <Stack.Screen name="recruiter/applicants" options={{ title: 'Applicants' }} />
            <Stack.Screen name="recruiter/shifts" options={{ title: 'My locum shifts' }} />
            <Stack.Screen name="recruiter/shift-form" options={{ title: 'Locum shift' }} />
            <Stack.Screen name="recruiter/shift-bookings" options={{ title: 'Shift requests' }} />
            <Stack.Screen name="vendor/listings" options={{ title: 'My listings' }} />
            <Stack.Screen name="vendor/listing-form" options={{ title: 'Listing' }} />
            <Stack.Screen name="vendor/enquiries" options={{ title: 'Enquiries' }} />
            <Stack.Screen name="admin" options={{ title: 'Verification' }} />
          </Stack>
        </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
