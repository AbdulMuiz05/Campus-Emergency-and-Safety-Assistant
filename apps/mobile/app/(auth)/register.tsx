import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { apiErrorMessage } from '../../src/lib/api';
import { Button, Field, InlineError, PageHeader, Screen } from '../../src/components/ui';

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    studentId: '',
    department: '',
    phone: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setError(null);
    if (form.name.trim().length < 2) return setError('Enter your full name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      return setError('Password must be at least 8 characters and include a letter and a number.');
    }
    if (form.password !== form.confirm) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        studentId: form.studentId.trim() || undefined,
        department: form.department.trim() || undefined,
        phone: form.phone.trim() || undefined,
      });
      router.replace('/(tabs)');
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <PageHeader title="Create your account" subtitle="Register with your university email to access campus safety services." />
        {error ? <InlineError message={error} /> : null}
        <Field label="Full name" value={form.name} onChangeText={set('name')} placeholder="Your full name" />
        <Field
          label="University email"
          value={form.email}
          onChangeText={set('email')}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@campus.edu"
        />
        <Field
          label="Password"
          value={form.password}
          onChangeText={set('password')}
          secureTextEntry
          placeholder="At least 8 characters with a letter and a number"
        />
        <Field label="Confirm password" value={form.confirm} onChangeText={set('confirm')} secureTextEntry />
        <Field label="Student ID" optional value={form.studentId} onChangeText={set('studentId')} placeholder="e.g. STU-2026-0142" />
        <Field label="Department" optional value={form.department} onChangeText={set('department')} placeholder="e.g. Computer Science" />
        <Field
          label="Phone"
          optional
          value={form.phone}
          onChangeText={set('phone')}
          keyboardType="phone-pad"
          placeholder="+92 300 1234567"
        />
        <Button label="Create account" onPress={submit} loading={submitting} />
        <View className="mt-4 flex-row items-center justify-center gap-1">
          <Text className="text-sm text-muted">Already have an account?</Text>
          <Pressable onPress={() => router.back()} accessibilityRole="link" hitSlop={8}>
            <Text className="text-sm font-semibold text-brand-600">Sign in</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
