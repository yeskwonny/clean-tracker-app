import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { DustBunny } from '@/components/dust-bunny';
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
          <DustBunny size={88} />
          <ThemedText accessibilityRole="header">Couldn&apos;t load your home</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Check your connection and try again.
          </ThemedText>
          <Button title="Try again" onPress={() => refresh()} style={styles.button} />
          <Pressable accessibilityRole="button" style={styles.signOut} onPress={() => signOut().catch(() => {})}>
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
  button: { alignSelf: 'stretch', marginTop: Spacing.two },
  signOut: { minHeight: 44, justifyContent: 'center' },
});
