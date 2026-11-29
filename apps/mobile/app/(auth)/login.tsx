import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { apiErrorMessage } from '../../src/lib/api';
import { Button, Field, InlineError, Screen, Card } from '../../src/components/ui';

const DEMO_ACCOUNTS = __DEV__
  ? [
      { label: 'Student', email: 'student@campus.edu', password: 'Student@123' },
      { label: 'Security', email: 'security@campus.edu', password: 'Security@123' },
      { label: 'Admin', email: 'admin@campus.edu', password: 'Admin@123' },
    ]
  : [];

export default function LoginScreen() {
  const { login, t } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email, password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="items-center pb-6 pt-12">
          <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-brand-600">
            <Ionicons name="shield-checkmark" size={34} color="#FFFFFF" />
          </View>
          <Text className="text-2xl font-bold text-ink">{t('login.title')}</Text>
          <Text className="mt-2 px-6 text-center text-sm leading-5 text-muted">{t('login.subtitle')}</Text>
        </View>

        <Card>
          {error ? <InlineError message={error} /> : null}
          <Field
            label={t('login.email')}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="you@campus.edu"
          />
          <Field
            label={t('login.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Your password"
            onSubmitEditing={submit}
          />
          <Button label={t('login.submit')} onPress={submit} loading={submitting} className="mt-1" />

          <View className="mt-4 flex-row items-center justify-center gap-1">
            <Text className="text-sm text-muted">{t('login.noAccount')}</Text>
            <Pressable onPress={() => router.push('/register')} accessibilityRole="link" hitSlop={8}>
              <Text className="text-sm font-semibold text-brand-600">{t('login.register')}</Text>
            </Pressable>
          </View>
        </Card>

        {__DEV__ ? (
          <View className="mt-6">
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{t('login.demo')}</Text>
            <Text className="mb-3 text-sm text-muted">{t('login.demoHint')}</Text>
            <View className="flex-row flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <Pressable
                  key={account.email}
                  onPress={() => {
                    setEmail(account.email);
                    setPassword(account.password);
                  }}
                  className="rounded-full border border-line bg-surface px-4 py-2"
                  accessibilityRole="button"
                >
                  <Text className="text-sm font-medium text-ink">{account.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}
