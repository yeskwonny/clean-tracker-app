import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { signInWithPassword, signUpWithPassword } from '@/lib/auth';

// Supabase's default minimum. Keep in sync with Auth > Providers > Email if changed.
const MIN_PASSWORD_LENGTH = 6;

type Mode = 'sign-in' | 'sign-up';

function looksLikeEmail(value: string) {
  return /^\S+@\S+\.\S+$/.test(value);
}

// Supabase's raw messages are fine for most cases; reword the common ones.
function friendlyError(e: unknown) {
  const code = (e as { code?: string })?.code;
  if (code === 'invalid_credentials') return 'Wrong email or password.';
  if (code === 'user_already_exists' || code === 'email_exists') {
    return 'This email already has an account. Sign in instead.';
  }
  if (code === 'weak_password') return 'Pick a stronger password.';
  if (code === 'email_not_confirmed') return 'Confirm your email first, then sign in.';
  return e instanceof Error ? e.message : 'Something went wrong. Try again.';
}

export default function SignInScreen() {
  const theme = useTheme();
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignUp = mode === 'sign-up';
  const trimmedEmail = email.trim().toLowerCase();
  const passwordOk = password.length >= MIN_PASSWORD_LENGTH;
  const canSubmit = looksLikeEmail(trimmedEmail) && passwordOk;

  async function handleSubmit() {
    if (!canSubmit || busy) return;
    setBusy(true);
    setError(null);
    try {
      // On success the session changes and the root layout swaps to the app.
      if (isSignUp) {
        await signUpWithPassword(trimmedEmail, password);
      } else {
        await signInWithPassword(trimmedEmail, password);
      }
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  function toggleMode() {
    setMode(isSignUp ? 'sign-in' : 'sign-up');
    setError(null);
  }

  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.backgroundSelected }];

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={[styles.flex, styles.container]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <ThemedText type="subtitle">{isSignUp ? 'Create account' : 'Sign in'}</ThemedText>
          <ThemedText themeColor="textSecondary">
            {isSignUp
              ? 'Use your email and a password to get started.'
              : 'Welcome back. Sign in with your email and password.'}
          </ThemedText>
        </View>

        <TextInput
          style={inputStyle}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType={isSignUp ? 'username' : 'emailAddress'}
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          submitBehavior="submit"
          autoFocus
        />

        <View style={styles.field}>
          <TextInput
            ref={passwordRef}
            style={inputStyle}
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={theme.textSecondary}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            // Lets iOS/Android offer a strong password on sign-up and autofill on sign-in.
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            textContentType={isSignUp ? 'newPassword' : 'password'}
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
          />
          {isSignUp && (
            <ThemedText type="small" themeColor="textSecondary">
              At least {MIN_PASSWORD_LENGTH} characters.
            </ThemedText>
          )}
        </View>

        {error && (
          <ThemedText type="small" themeColor="danger">
            {error}
          </ThemedText>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={handleSubmit}
          disabled={!canSubmit || busy}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.accent, opacity: !canSubmit || busy ? 0.4 : pressed ? 0.8 : 1 },
          ]}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={styles.buttonText}>{isSignUp ? 'Create account' : 'Sign in'}</ThemedText>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={toggleMode}
          style={styles.switchMode}>
          <ThemedText type="small" themeColor="textSecondary">
            {isSignUp ? 'Already have an account? Sign in' : 'New here? Create an account'}
          </ThemedText>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    paddingHorizontal: Spacing.four,
    justifyContent: 'center',
    gap: Spacing.three,
  },
  header: { gap: Spacing.two, marginBottom: Spacing.three },
  field: { gap: Spacing.one },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    fontSize: 17,
  },
  button: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  buttonText: { color: '#fff', fontWeight: 600 },
  switchMode: { alignItems: 'center', paddingVertical: Spacing.two },
});
