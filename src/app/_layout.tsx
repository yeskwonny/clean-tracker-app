import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Colors } from '@/constants/theme';
import { SessionProvider, useSession } from '@/lib/auth';
import { ProfileProvider, useProfile } from '@/lib/profile';

SplashScreen.preventAutoHideAsync();

const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: Colors.light.background, text: Colors.light.text },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  // If the fonts can't load, carry on with the system font rather than hang on the splash.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SessionProvider>
      <ProfileProvider>
        <ThemeProvider value={navigationTheme}>
          <StatusBar style="dark" />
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
