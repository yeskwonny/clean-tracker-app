import { Alert, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { signOut, useSession } from '@/lib/auth';

async function handleSignOut() {
  try {
    // On success the session clears and the root layout swaps to sign-in.
    await signOut();
  } catch {
    // Supabase keeps the session when the sign-out request fails, so say so.
    Alert.alert("Couldn't sign out", 'Check your connection and try again.');
  }
}

// Placeholder until the home map is built.
export default function HomeScreen() {
  const theme = useTheme();
  const { session } = useSession();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ThemedText type="subtitle">Your home</ThemedText>
      <ThemedText themeColor="textSecondary">Signed in as {session?.user.email}</ThemedText>
      <Pressable accessibilityRole="button" onPress={handleSignOut}>
        <ThemedText type="small" themeColor="accent">
          Sign out
        </ThemedText>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingBottom: BottomTabInset,
  },
});
