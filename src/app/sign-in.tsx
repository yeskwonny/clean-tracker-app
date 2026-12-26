import { useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { DustBunny } from '@/components/dust-bunny';
import { Hills } from '@/components/hills';
import { ThemedText } from '@/components/themed-text';
import { Nunito, Radius, Spacing } from '@/constants/theme';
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

  const inputStyle = [
    styles.input,
    { color: theme.text, borderColor: theme.border, backgroundColor: theme.backgroundElement },
  ];

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]}>
      <Hills />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <DustBunny size={88} />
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
            placeholderTextColor={theme.placeholder}
            selectionColor={theme.accent}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType={isSignUp ? 'username' : 'emailAddress'}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            submitBehavior="submit"
          />

          <View style={styles.field}>
            <TextInput
              ref={passwordRef}
              style={inputStyle}
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={theme.placeholder}
              selectionColor={theme.accent}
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

          <Button
            title={isSignUp ? 'Create account' : 'Sign in'}
            onPress={handleSubmit}
            disabled={!canSubmit}
            busy={busy}
          />

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={toggleMode}
            style={styles.switchMode}>
            <ThemedText type="smallBold">
              {isSignUp ? 'Already have an account? Sign in' : 'New here? Create an account'}
            </ThemedText>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
    justifyContent: 'center',
    gap: Spacing.three,
  },
  header: { gap: Spacing.two, marginBottom: Spacing.two },
  field: { gap: Spacing.one },
  input: {
    borderWidth: 2,
    borderRadius: Radius.card,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    fontFamily: Nunito.bold,
    fontSize: 17,
  },
  switchMode: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
});
