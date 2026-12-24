import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { signOut } from '@/lib/auth';
import { useProfile } from '@/lib/profile';

// Shown while a signed-in user's profile loads (usually a blink after sign-in),
// or when it couldn't be read, so we never guess between the survey and home.
export default function ProfileStatusScreen() {
  const theme = useTheme();
  const { status, refresh } = useProfile();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {status === 'error' ? (
        <>
          <ThemedText type="smallBold">Couldn&apos;t load your home</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Check your connection and try again.
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => refresh()}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
            ]}>
            <ThemedText style={styles.buttonText}>Try again</ThemedText>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => signOut().catch(() => {})}>
            <ThemedText type="small" themeColor="textSecondary">
              Sign out
            </ThemedText>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator color={theme.textSecondary} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: Spacing.five,
    marginTop: Spacing.two,
  },
  buttonText: { color: '#fff', fontWeight: 600 },
});
