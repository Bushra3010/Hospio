import { router } from 'expo-router';

// Return to the previous screen, or to the Account tab if this screen was opened directly (e.g. from a link).
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/account');
}
