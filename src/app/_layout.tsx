import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { SessionProvider, useSession } from '@/lib/auth';
import { ProfileProvider, useProfile } from '@/lib/profile';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <SessionProvider>
      <ProfileProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <SplashScreenController />
          <RootNavigator />
        </ThemeProvider>
      </ProfileProvider>
    </SessionProvider>
  );
}

// Keep the splash up until the stored session and the profile are read, so signed-in
// users never see the sign-in screen or the survey flash.
function SplashScreenController() {
  const { isLoading } = useSession();
  const { status } = useProfile();
  const ready = !isLoading && status !== 'loading';
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);
  return null;
}

function RootNavigator() {
  const { session } = useSession();
  const { status, onboarded } = useProfile();
  const signedIn = !!session;
  const profileReady = status === 'ready';
  // Exactly one group is available at a time: sign-in, profile loading/error,
  // the survey, or the app.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn && profileReady && onboarded}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && profileReady && !onboarded}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !profileReady}>
        <Stack.Screen name="profile-status" />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
