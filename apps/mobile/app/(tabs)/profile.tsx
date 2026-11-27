import React, { useState } from 'react';
import { Alert, I18nManager, Pressable, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { userApi, apiErrorMessage } from '../../src/lib/api';
import { useAuth } from '../../src/context/AuthContext';
import { initials } from '../../src/lib/format';
import { Badge, Button, Card, InfoRow, InlineError, Screen } from '../../src/components/ui';

export default function ProfileScreen() {
  const { user, logout, updateUser, t, language } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!user) return null;

  const privacy = user.privacy ?? { shareLocationByDefault: true, allowAnonymousReports: true };

  const savePrivacy = async (patch: Partial<typeof privacy>) => {
    const next = { ...privacy, ...patch };
    setSaving(true);
    setError(null);
    try {
      await userApi.updateMe({ privacy: next });
      await updateUser({ privacy: next });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changeLanguage = async (next: 'en' | 'ur') => {
    if (next === language || saving) return;
    setSaving(true);
    setError(null);
    try {
      await userApi.updateMe({ language: next });
      await updateUser({ language: next });
      if (next === 'ur' && !I18nManager.isRTL) {
        I18nManager.forceRTL(true);
        Alert.alert(
          'Urdu selected',
          'Right-to-left layout will be applied the next time the app starts. Restart the app to see it fully.',
        );
      }
      if (next === 'en' && I18nManager.isRTL) {
        I18nManager.forceRTL(false);
      }
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const signOut = () => {
    Alert.alert('Sign out?', 'You will need to sign in again to send requests.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          setSigningOut(true);
          await logout();
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <Screen>
      <Text className="mb-4 mt-3 text-2xl font-bold text-ink">{t('profile.title')}</Text>

      {error ? <InlineError message={error} /> : null}

      <Card className="mb-4">
        <View className="flex-row items-center gap-3">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-brand-600">
            <Text className="text-lg font-bold text-white">{initials(user.name)}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-ink">{user.name}</Text>
            <Text className="text-sm text-muted">{user.email}</Text>
            <View className="mt-1 flex-row gap-2">
              <Badge tone="info">{user.role}</Badge>
              {user.studentId ? <Badge tone="neutral">{user.studentId}</Badge> : null}
            </View>
          </View>
        </View>
        <View className="mt-3">
          <InfoRow label="Department" value={user.department || '—'} />
          <InfoRow label="Phone" value={user.phone || '—'} />
          <InfoRow label="Member since" value={new Date(user.createdAt).toLocaleDateString('en-GB')} />
        </View>
      </Card>

      <Card className="mb-4">
        <Text className="mb-3 text-base font-semibold text-ink">{t('profile.language')}</Text>
        <View className="flex-row gap-2">
          {([
            { value: 'en', label: 'English' },
            { value: 'ur', label: 'اردو' },
          ] as const).map((option) => {
            const active = language === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => void changeLanguage(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                className={`flex-1 items-center rounded-xl border py-2.5 ${
                  active ? 'border-brand-600 bg-brand-50' : 'border-line bg-surface'
                }`}
              >
                <Text className={`text-sm font-semibold ${active ? 'text-brand-700' : 'text-ink'}`}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text className="mt-2 text-xs leading-4 text-muted">
          Urdu switches the interface to right-to-left. A restart applies the layout across the app.
        </Text>
      </Card>

      <Card className="mb-4">
        <Text className="mb-2 text-base font-semibold text-ink">{t('profile.privacy')}</Text>
        <View className="flex-row items-center justify-between py-2">
          <View className="flex-1 pr-3">
            <Text className="text-sm font-medium text-ink">{t('profile.shareLocation')}</Text>
            <Text className="text-xs text-muted">Pre-fill location sharing on new requests.</Text>
          </View>
          <Switch
            value={privacy.shareLocationByDefault}
            onValueChange={(value) => void savePrivacy({ shareLocationByDefault: value })}
            disabled={saving}
            trackColor={{ true: '#1F5FAE', false: '#CBD5E1' }}
            accessibilityLabel={t('profile.shareLocation')}
          />
        </View>
        <View className="flex-row items-center justify-between border-t border-line/70 py-2">
          <View className="flex-1 pr-3">
            <Text className="text-sm font-medium text-ink">{t('profile.anonymous')}</Text>
            <Text className="text-xs text-muted">Submit incident reports without your name shown to students.</Text>
          </View>
          <Switch
            value={privacy.allowAnonymousReports}
            onValueChange={(value) => void savePrivacy({ allowAnonymousReports: value })}
            disabled={saving}
            trackColor={{ true: '#1F5FAE', false: '#CBD5E1' }}
            accessibilityLabel={t('profile.anonymous')}
          />
        </View>
      </Card>

      <Card className="mb-4">
        <Pressable
          onPress={() => router.push('/notifications')}
          className="flex-row items-center justify-between py-2"
          accessibilityRole="button"
        >
          <View className="flex-row items-center gap-3">
            <Ionicons name="notifications-outline" size={20} color="#1F5FAE" />
            <Text className="text-sm font-medium text-ink">Notifications</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#8694A5" />
        </Pressable>
        <Pressable
          onPress={() => router.push('/timer')}
          className="flex-row items-center justify-between border-t border-line/70 py-2"
          accessibilityRole="button"
        >
          <View className="flex-row items-center gap-3">
            <Ionicons name="timer-outline" size={20} color="#167A43" />
            <Text className="text-sm font-medium text-ink">Safety timer</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#8694A5" />
        </Pressable>
        <Pressable
          onPress={() => router.push('/lost-found')}
          className="flex-row items-center justify-between border-t border-line/70 py-2"
          accessibilityRole="button"
        >
          <View className="flex-row items-center gap-3">
            <Ionicons name="search-outline" size={20} color="#1F5FAE" />
            <Text className="text-sm font-medium text-ink">Lost & Found</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#8694A5" />
        </Pressable>
      </Card>

      <Button label={t('profile.signOut')} variant="outline" onPress={signOut} loading={signingOut} />

      <Text className="mt-4 px-2 text-center text-xs leading-5 text-muted">
        Your name, phone and location are only shared with authorised campus responders according to your privacy
        settings and active requests.
      </Text>
    </Screen>
  );
}
