import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { STATUS_META, type BadgeTone } from '@campus/shared';

export function Screen({
  children,
  scroll = true,
  padded = true,
  style,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: ViewStyle;
}) {
  const content = (
    <View className={padded ? 'flex-1 px-4 pb-8' : 'flex-1'} style={style}>
      {children}
    </View>
  );
  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

export function PageHeader({
  title,
  subtitle,
  back = true,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <View className="mb-4 mt-2 flex-row items-start justify-between gap-3">
      <View className="flex-1 flex-row items-start gap-2">
        {back && (
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={10}
            className="mt-1 h-9 w-9 items-center justify-center rounded-full bg-surface border border-line"
          >
            <Ionicons name="chevron-back" size={20} color="#17212B" />
          </Pressable>
        )}
        <View className="flex-1">
          <Text
            className="text-2xl font-bold text-ink"
            style={{ writingDirection: 'ltr', textAlign: 'left' }}
          >
            {title}
          </Text>
          {subtitle ? <Text className="mt-1 text-sm leading-5 text-muted">{subtitle}</Text> : null}
        </View>
      </View>
      {right}
    </View>
  );
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <View className={`rounded-2xl border border-line bg-surface p-4 ${className}`}>{children}</View>;
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
type ButtonSize = 'md' | 'sm';

const BUTTON_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 border-brand-600',
  secondary: 'bg-teal-500 border-teal-500',
  danger: 'bg-danger-500 border-danger-500',
  ghost: 'bg-transparent border-transparent',
  outline: 'bg-surface border-line',
};

const BUTTON_TEXT: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-white',
  danger: 'text-white',
  ghost: 'text-brand-600',
  outline: 'text-ink',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  className = '',
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  className?: string;
}) {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`flex-row items-center justify-center gap-2 rounded-xl border ${
        size === 'sm' ? 'px-3 py-2' : 'px-4 py-3'
      } ${BUTTON_CLASSES[variant]} ${inactive ? 'opacity-50' : 'active:opacity-80'} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? '#1F5FAE' : '#FFFFFF'} />
      ) : (
        icon
      )}
      <Text className={`${size === 'sm' ? 'text-sm' : 'text-base'} font-semibold ${BUTTON_TEXT[variant]}`}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  error,
  optional,
  multiline,
  ...props
}: TextInputProps & { label: string; error?: string; optional?: boolean }) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-sm font-medium text-ink">
        {label}
        {optional ? <Text className="text-xs font-normal text-muted"> (optional)</Text> : null}
      </Text>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor="#8694A5"
        className={`rounded-xl border bg-surface px-3.5 py-3 text-base text-ink ${
          error ? 'border-danger-500' : 'border-line'
        } ${multiline ? 'min-h-[92px]' : ''}`}
        style={multiline ? { textAlignVertical: 'top' } : undefined}
      />
      {error ? <Text className="mt-1 text-xs text-danger-600">{error}</Text> : null}
    </View>
  );
}

export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  columns = 1,
}: {
  label?: string;
  options: { value: T; label: string; description?: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
  columns?: 1 | 2;
}) {
  return (
    <View className="mb-4">
      {label ? <Text className="mb-2 text-sm font-medium text-ink">{label}</Text> : null}
      <View className={columns === 2 ? 'flex-row flex-wrap gap-2' : 'gap-2'}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              className={`rounded-xl border px-3.5 py-3 ${
                columns === 2 ? 'w-[48%]' : ''
              } ${selected ? 'border-brand-600 bg-brand-50' : 'border-line bg-surface'}`}
            >
              <Text className={`text-sm font-semibold ${selected ? 'text-brand-700' : 'text-ink'}`}>
                {option.label}
              </Text>
              {option.description ? (
                <Text className="mt-0.5 text-xs leading-4 text-muted">{option.description}</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-canvas border-line',
  info: 'bg-brand-50 border-brand-100',
  warning: 'bg-warning-50 border-warning-100',
  success: 'bg-success-50 border-success-100',
  danger: 'bg-danger-50 border-danger-100',
};

const TONE_TEXT: Record<BadgeTone, string> = {
  neutral: 'text-muted',
  info: 'text-brand-700',
  warning: 'text-warning-700',
  success: 'text-success-700',
  danger: 'text-danger-700',
};

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: React.ReactNode }) {
  return (
    <View className={`self-start rounded-full border px-2.5 py-1 ${TONE_CLASSES[tone]}`}>
      <Text className={`text-xs font-semibold ${TONE_TEXT[tone]}`}>{children}</Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status.replace(/_/g, ' '), tone: 'neutral' as BadgeTone };
  return (
    <Badge tone={meta.tone}>{meta.label}</Badge>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View className="mb-3 mt-1 flex-row items-center justify-between">
      <Text className="text-base font-semibold text-ink">{title}</Text>
      {action}
    </View>
  );
}

export function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8}>
      <Text className="text-sm font-semibold text-brand-600">{label}</Text>
    </Pressable>
  );
}

export function Loading({ label = 'Loading...' }: { label?: string }) {
  return (
    <View className="items-center justify-center gap-3 py-16">
      <ActivityIndicator size="large" color="#1F5FAE" />
      <Text className="text-sm text-muted">{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <View className="items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-6 py-12">
      <View className="mb-3 rounded-2xl bg-canvas p-3">
        <Ionicons name="file-tray-outline" size={26} color="#526170" />
      </View>
      <Text className="text-base font-semibold text-ink">{title}</Text>
      {description ? <Text className="mt-1 text-center text-sm text-muted">{description}</Text> : null}
      {action ? <View className="mt-4">{action}</View> : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View className="items-center justify-center rounded-2xl border border-danger-100 bg-danger-50 px-6 py-10">
      <Ionicons name="cloud-offline-outline" size={30} color="#B42318" />
      <Text className="mt-3 text-base font-semibold text-ink">Could not load this content</Text>
      <Text className="mt-1 text-center text-sm text-muted">{message}</Text>
      {onRetry ? (
        <Button label="Retry" variant="outline" size="sm" className="mt-4" onPress={onRetry} />
      ) : null}
    </View>
  );
}

export function InlineError({ message }: { message: string }) {
  return (
    <View className="mb-3 flex-row items-start gap-2 rounded-xl border border-danger-100 bg-danger-50 px-3 py-2.5">
      <Ionicons name="alert-circle-outline" size={18} color="#B42318" style={{ marginTop: 1 }} />
      <Text className="flex-1 text-sm text-danger-700">{message}</Text>
    </View>
  );
}

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-4 border-b border-line/70 py-2.5 last:border-0">
      <Text className="text-sm text-muted">{label}</Text>
      <Text className="flex-1 text-right text-sm font-medium text-ink">{value}</Text>
    </View>
  );
}

export const shadow = StyleSheet.create({
  card: {
    shadowColor: '#17212B',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
