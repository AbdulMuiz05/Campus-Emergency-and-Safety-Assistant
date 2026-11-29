import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Accessibility,
  CalendarDays,
  Check,
  Globe2,
  GraduationCap,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { apiErrorMessage, authApi, userApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, initials, cn } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';
import { Toggle, SectionCard } from '../../components/ui/Controls';
import { Badge } from '../../components/ui/Badge';
import { ImageUploader } from '../../components/ui/ImageUploader';
import { PasswordInput } from '../../components/PasswordInput';

const ROLE_LABELS: Record<string, string> = {
  student: 'Student',
  security: 'Security staff',
  medical: 'Medical staff',
  admin: 'Administrator',
};

const SCALES = [
  { value: 1, label: 'Default' },
  { value: 1.15, label: 'Large' },
  { value: 1.3, label: 'Largest' },
];

export function ProfilePage({ backTo = '/home' }: { backTo?: string }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, updateUser, logout } = useAuth();
  const { language, settings, updateSettings } = useSettings();

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [avatar, setAvatar] = useState<string[]>(user?.avatarUrl ? [user.avatarUrl] : []);
  const [profileErrors, setProfileErrors] = useState<{ name?: string; phone?: string }>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone ?? '');
    setDepartment(user.department ?? '');
    setAvatar(user.avatarUrl ? [user.avatarUrl] : []);
  }, [user?.id]);

  if (!user) return null;

  const saveProfile = async () => {
    const next: typeof profileErrors = {};
    if (name.trim().length < 2) next.name = 'Enter your full name.';
    if (phone && !/^[+0-9()\-\s]{7,20}$/.test(phone.trim())) next.phone = 'Enter a valid phone number.';
    setProfileErrors(next);
    if (Object.keys(next).length > 0) return;

    setSavingProfile(true);
    try {
      const response = await userApi.updateMe({
        name: name.trim(),
        phone: phone.trim(),
        department: department.trim(),
        avatarUrl: avatar[0] ?? '',
      });
      updateUser(response.data);
      toast.success('Profile updated.');
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  };

  const savePreferences = async (partial: Record<string, unknown>) => {
    setSavingPrefs(true);
    try {
      const response = await userApi.updateMe(partial);
      updateUser(response.data);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setSavingPrefs(false);
    }
  };

  const changeLanguage = (next: 'en' | 'ur') => {
    updateSettings({ language: next });
    void savePreferences({ language: next });
  };

  const changeAccessibility = (partial: Partial<NonNullable<typeof user.accessibility>>) => {
    const current = {
      textScale: settings.textScale,
      highContrast: settings.highContrast,
      reducedMotion: settings.reducedMotion,
      ...partial,
    };
    updateSettings(partial);
    void savePreferences({ accessibility: current });
  };

  const changePrivacy = (partial: Partial<NonNullable<typeof user.privacy>>) => {
    const current = {
      shareLocationByDefault: user.privacy?.shareLocationByDefault ?? true,
      allowAnonymousReports: user.privacy?.allowAnonymousReports ?? false,
      ...partial,
    };
    void savePreferences({ privacy: current });
  };

  const changePassword = async () => {
    const next: typeof passwordErrors = {};
    if (!currentPassword) next.currentPassword = 'Enter your current password.';
    if (newPassword.length < 8) next.newPassword = 'Use at least 8 characters.';
    else if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      next.newPassword = 'Include at least one letter and one number.';
    }
    if (confirmPassword !== newPassword) next.confirmPassword = 'Passwords do not match.';
    setPasswordErrors(next);
    setPasswordError(null);
    if (Object.keys(next).length > 0) return;

    setChangingPassword(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      toast.success('Password changed. Use it the next time you sign in.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setPasswordError(apiErrorMessage(error));
    } finally {
      setChangingPassword(false);
    }
  };

  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Profile & settings" subtitle="Manage your account, privacy and accessibility preferences." back={backTo} />

      <div className="space-y-5">
        <section className="card overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-brand-600 to-teal-600" aria-hidden />
          <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="-mt-10 flex items-end gap-4">
              {avatar[0] ? (
                <img
                  src={avatar[0]}
                  alt={user.name}
                  className="h-20 w-20 rounded-2xl border-4 border-surface object-cover shadow-sm"
                />
              ) : (
                <span className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-surface bg-brand-50 text-2xl font-semibold text-brand-700 shadow-sm">
                  {initials(user.name)}
                </span>
              )}
              <div className="pb-1">
                <h2 className="text-xl font-semibold text-ink sm:-translate-y-3">{user.name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                  <Badge tone="info">{ROLE_LABELS[user.role] ?? user.role}</Badge>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" aria-hidden /> {user.email}
                  </span>
                </div>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void signOut()} icon={<LogOut className="h-4 w-4" />}>
              Sign out
            </Button>
          </div>
        </section>

        <SectionCard title="Personal information" description="Shown to staff when you request help.">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={profileErrors.name}
                maxLength={80}
                required
              />
              <Input
                label="Phone number"
                optional
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                error={profileErrors.phone}
                maxLength={20}
              />
              <Input
                label="Department"
                optional
                placeholder="e.g. Computer Science"
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                maxLength={80}
              />
              <div>
                <span className="field-label">Email</span>
                <div className="field-input flex items-center gap-2 bg-canvas text-muted">
                  <Mail className="h-4 w-4" aria-hidden /> {user.email}
                </div>
              </div>
            </div>

            <ImageUploader value={avatar} onChange={setAvatar} max={1} label="Profile photo (optional)" />

            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-xs text-muted">
                {user.role === 'student' && user.studentId ? (
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden /> Student ID: {user.studentId}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden /> Member since {formatDate(user.createdAt)}
                  </span>
                )}
              </p>
              <Button loading={savingProfile} onClick={() => void saveProfile()} icon={<Save className="h-4 w-4" />}>
                Save profile
              </Button>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-5 lg:grid-cols-2">
          <SectionCard title="Language" description="The interface updates immediately, including right-to-left layout.">
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'en' as const, label: 'English', native: 'English' },
                { value: 'ur' as const, label: 'Urdu', native: 'اردو' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => changeLanguage(option.value)}
                  aria-pressed={language === option.value}
                  className={cn(
                    'flex items-center justify-between rounded-xl border px-4 py-3 text-start text-sm font-medium transition',
                    language === option.value
                      ? 'border-brand-600 bg-brand-50 text-brand-800'
                      : 'border-line bg-surface text-ink hover:bg-canvas',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Globe2 className="h-4 w-4" aria-hidden />
                    {option.label}
                  </span>
                  <span className="text-base">{option.native}</span>
                  {language === option.value && <Check className="h-4 w-4" aria-hidden />}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">
              Emergency content and staff notes are shown in the language staff provide them.
            </p>
          </SectionCard>

          <SectionCard title="Privacy" description="Control what is shared when you ask for help.">
            <div className="space-y-4">
              <Toggle
                label="Share my location by default"
                description="Pre-fill location sharing on new emergency requests. You can change it each time."
                checked={user.privacy?.shareLocationByDefault ?? true}
                onChange={(checked) => changePrivacy({ shareLocationByDefault: checked })}
              />
              <Toggle
                label="Allow anonymous reports"
                description="Submit safety incidents without showing your name to other students. Staff always see reporter details."
                checked={user.privacy?.allowAnonymousReports ?? false}
                onChange={(checked) => changePrivacy({ allowAnonymousReports: checked })}
              />
              {savingPrefs && <p className="text-xs text-muted">Saving preferences...</p>}
            </div>
          </SectionCard>
        </div>

        <SectionCard
          title="Accessibility"
          description="Adjust the app to suit your reading and motion needs."
          action={<Accessibility className="h-5 w-5 text-muted" aria-hidden />}
        >
          <div className="space-y-4">
            <div>
              <p className="field-label">Text size</p>
              <div className="flex flex-wrap gap-2">
                {SCALES.map((scale) => (
                  <Button
                    key={scale.value}
                    variant={settings.textScale === scale.value ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => changeAccessibility({ textScale: scale.value })}
                    aria-pressed={settings.textScale === scale.value}
                  >
                    {scale.label}
                  </Button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted">Large text applies across pages and dialogs.</p>
            </div>
            <Toggle
              label="High contrast"
              description="Increase contrast for text, borders and interactive controls."
              checked={settings.highContrast}
              onChange={(checked) => changeAccessibility({ highContrast: checked })}
            />
            <Toggle
              label="Reduce motion"
              description="Minimise animations and transitions."
              checked={settings.reducedMotion}
              onChange={(checked) => changeAccessibility({ reducedMotion: checked })}
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Change password"
          description="Use at least 8 characters with a letter and a number."
          action={<KeyRound className="h-5 w-5 text-muted" aria-hidden />}
        >
          <div className="space-y-4">
            <PasswordInput
              name="current-password"
              label="Current password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              error={passwordErrors.currentPassword}
              autoComplete="current-password"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordInput
                name="new-password"
                label="New password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                error={passwordErrors.newPassword}
                autoComplete="new-password"
              />
              <PasswordInput
                name="confirm-password"
                label="Confirm new password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                error={passwordErrors.confirmPassword}
                autoComplete="new-password"
              />
            </div>
            {passwordError && (
              <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
                {passwordError}
              </div>
            )}
            <div className="flex justify-end">
              <Button loading={changingPassword} onClick={() => void changePassword()} icon={<ShieldCheck className="h-4 w-4" />}>
                Update password
              </Button>
            </div>
          </div>
        </SectionCard>

        <div className="flex items-center gap-2 rounded-xl bg-canvas px-4 py-3 text-xs text-muted">
          <UserRound className="h-4 w-4 shrink-0" aria-hidden />
          Your name, phone and location are only shared with authorised campus responders according to your privacy
          settings and active requests.
        </div>
      </div>
    </div>
  );
}
