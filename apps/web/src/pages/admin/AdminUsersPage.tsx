import { useEffect, useState, type FormEvent } from 'react';
import { Search, ShieldCheck, UserPlus, Users, UserX, Pencil, RotateCcw } from 'lucide-react';
import type { PaginationMeta, Role, StaffRole, User } from '@campus/shared';
import { adminApi, apiErrorMessage } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, initials, relativeTime } from '../../lib/utils';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { Badge } from '../../components/ui/Badge';
import { Toggle } from '../../components/ui/Controls';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';
import { PasswordInput } from '../../components/PasswordInput';

const ROLE_LABELS: Record<Role, string> = {
  student: 'Student',
  security: 'Security',
  medical: 'Medical',
  admin: 'Administrator',
};

const STAFF_ROLES: { value: StaffRole; label: string }[] = [
  { value: 'security', label: 'Security' },
  { value: 'medical', label: 'Medical' },
  { value: 'admin', label: 'Administrator' },
];

interface CreateForm {
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  phone: string;
  department: string;
}

const EMPTY_CREATE: CreateForm = {
  name: '',
  email: '',
  password: '',
  role: 'security',
  phone: '',
  department: '',
};

interface EditForm {
  name: string;
  role: Role;
  phone: string;
  department: string;
  isActive: boolean;
}

export function AdminUsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [role, setRole] = useState('all');
  const [active, setActive] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, loading, error, refresh } = useFetch<{ items: User[]; meta: PaginationMeta }>(
    async () =>
      adminApi.users({
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        role: role === 'all' ? undefined : role,
        active: active === 'all' ? undefined : active,
      }),
    [page, debouncedSearch, role, active],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(EMPTY_CREATE);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<User | null>(null);
  const [hardDelete, setHardDelete] = useState(false);
  const [removing, setRemoving] = useState(false);

  const updateCreate = <K extends keyof CreateForm>(key: K, value: CreateForm[K]) =>
    setCreateForm((current) => ({ ...current, [key]: value }));

  const openCreate = () => {
    setCreateForm(EMPTY_CREATE);
    setCreateError(null);
    setCreateOpen(true);
  };

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (createForm.name.trim().length < 2) {
      setCreateError('Enter the staff member’s full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email.trim())) {
      setCreateError('Enter a valid email address.');
      return;
    }
    if (createForm.password.length < 8 || !/[A-Za-z]/.test(createForm.password) || !/\d/.test(createForm.password)) {
      setCreateError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      await adminApi.createStaff({
        name: createForm.name.trim(),
        email: createForm.email.trim().toLowerCase(),
        password: createForm.password,
        role: createForm.role,
        phone: createForm.phone.trim() || undefined,
        department: createForm.department.trim() || undefined,
      });
      toast.success('Staff account created. Share the temporary password securely.');
      setCreateOpen(false);
      await refresh(true);
    } catch (err) {
      setCreateError(apiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (user: User) => {
    setEditing(user);
    setEditForm({
      name: user.name,
      role: user.role,
      phone: user.phone ?? '',
      department: user.department ?? '',
      isActive: user.isActive,
    });
    setEditError(null);
  };

  const submitEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing || !editForm) return;
    if (editForm.name.trim().length < 2) {
      setEditError('Enter the person’s full name.');
      return;
    }
    setSaving(true);
    setEditError(null);
    try {
      await adminApi.updateUser(editing.id, {
        name: editForm.name.trim(),
        role: editForm.role,
        phone: editForm.phone.trim(),
        department: editForm.department.trim(),
        isActive: editForm.isActive,
      });
      toast.success('Account updated.');
      setEditing(null);
      await refresh(true);
    } catch (err) {
      setEditError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (user: User) => {
    try {
      await adminApi.updateUser(user.id, { isActive: !user.isActive });
      toast.success(user.isActive ? 'Account deactivated.' : 'Account reactivated.');
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await adminApi.deleteUser(deleting.id, hardDelete);
      toast.success(hardDelete ? 'Account permanently deleted.' : 'Account deactivated.');
      setDeleting(null);
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setRemoving(false);
    }
  };

  const isSelf = (user: User) => user.id === me?.id;

  return (
    <div>
      <PageHeader
        title="Users & staff"
        subtitle="Create staff accounts, manage roles and deactivate access. Student accounts are created through registration."
        eyebrow="Staff console"
        actions={
          <Button onClick={openCreate} icon={<UserPlus className="h-4 w-4" />}>
            Create staff account
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, student ID or department"
            aria-label="Search users"
            className="ps-9"
          />
        </div>
        <Select
          aria-label="Filter by role"
          value={role}
          onChange={(event) => {
            setRole(event.target.value);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All roles' },
            ...Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label })),
          ]}
          className="w-40"
        />
        <Select
          aria-label="Filter by account status"
          value={active}
          onChange={(event) => {
            setActive(event.target.value);
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All accounts' },
            { value: 'true', label: 'Active' },
            { value: 'false', label: 'Deactivated' },
          ]}
          className="w-40"
        />
      </div>

      {loading && !data ? (
        <CardSkeleton rows={8} />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => void refresh()} />
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No accounts match these filters"
          description="Try a different role or status, or create a staff account for a responder."
          action={
            <Button onClick={openCreate} icon={<UserPlus className="h-4 w-4" />}>
              Create staff account
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Account</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Department</th>
                    <th className="px-4 py-3 font-semibold">Last sign-in</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data?.items.map((user) => (
                    <tr key={user.id} className={!user.isActive ? 'bg-canvas/50' : undefined}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-700">
                            {initials(user.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">
                              {user.name}
                              {isSelf(user) && <span className="ms-1.5 text-xs font-normal text-muted">(you)</span>}
                            </p>
                            <p className="truncate text-xs text-muted">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={user.role === 'admin' ? 'info' : user.role === 'student' ? 'neutral' : 'success'}>
                          {ROLE_LABELS[user.role]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-muted">{user.department || user.studentId || '-'}</td>
                      <td className="px-4 py-3 text-muted" title={user.lastLoginAt ? formatDateTime(user.lastLoginAt) : undefined}>
                        {user.lastLoginAt ? relativeTime(user.lastLoginAt) : 'Never'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={user.isActive ? 'success' : 'danger'} dot>
                          {user.isActive ? 'Active' : 'Deactivated'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(user)}
                            icon={<Pencil className="h-3.5 w-3.5" />}
                            aria-label={`Edit ${user.name}`}
                          />
                          {!isSelf(user) &&
                            (user.isActive ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-danger/30 text-danger hover:bg-danger-50"
                                onClick={() => {
                                  setDeleting(user);
                                  setHardDelete(false);
                                }}
                                icon={<UserX className="h-3.5 w-3.5" />}
                                aria-label={`Deactivate ${user.name}`}
                              />
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void quickToggle(user)}
                                icon={<RotateCcw className="h-3.5 w-3.5" />}
                                aria-label={`Reactivate ${user.name}`}
                              />
                            ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {data && <Pagination meta={data.meta} onPageChange={setPage} />}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => (creating ? undefined : setCreateOpen(false))}
        title="Create staff account"
        description="Security, medical and administrator accounts can access the staff console."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button type="submit" form="create-staff-form" loading={creating} icon={<ShieldCheck className="h-4 w-4" />}>
              Create account
            </Button>
          </>
        }
      >
        <form id="create-staff-form" onSubmit={(event) => void submitCreate(event)} className="space-y-4">
          <Input
            label="Full name"
            name="name"
            value={createForm.name}
            onChange={(event) => updateCreate('name', event.target.value)}
            maxLength={80}
            required
          />
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="off"
            value={createForm.email}
            onChange={(event) => updateCreate('email', event.target.value)}
            placeholder="staff.member@campus.edu"
            required
          />
          <PasswordInput
            label="Temporary password"
            name="password"
            autoComplete="new-password"
            value={createForm.password}
            onChange={(event) => updateCreate('password', event.target.value)}
            hint="At least 8 characters with a letter and a number. Share it securely and ask them to change it."
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Role"
              name="role"
              value={createForm.role}
              onChange={(event) => updateCreate('role', event.target.value as StaffRole)}
              options={STAFF_ROLES}
            />
            <Input
              label="Phone"
              name="phone"
              type="tel"
              value={createForm.phone}
              onChange={(event) => updateCreate('phone', event.target.value)}
              optional
            />
          </div>
          <Input
            label="Department"
            name="department"
            value={createForm.department}
            onChange={(event) => updateCreate('department', event.target.value)}
            optional
            placeholder="e.g. Campus Security"
          />
          {createError && (
            <div className="rounded-xl border border-danger/20 bg-danger-50 px-3 py-2 text-sm text-danger-700" role="alert">
              {createError}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => (saving ? undefined : setEditing(null))}
        title="Edit account"
        description={editing && isSelf(editing) ? 'You cannot change your own role or deactivate your own account.' : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="edit-user-form" loading={saving}>
              Save changes
            </Button>
          </>
        }
      >
        {editing && editForm && (
          <form id="edit-user-form" onSubmit={(event) => void submitEdit(event)} className="space-y-4">
            <div className="rounded-xl bg-canvas px-3 py-2.5">
              <p className="text-sm font-semibold text-ink">{editing.email}</p>
              <p className="text-xs text-muted">
                {ROLE_LABELS[editing.role]} · Joined {formatDateTime(editing.createdAt)}
              </p>
            </div>
            <Input
              label="Full name"
              name="edit-name"
              value={editForm.name}
              onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
              maxLength={80}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Role"
                name="edit-role"
                value={editForm.role}
                disabled={isSelf(editing)}
                onChange={(event) => setEditForm({ ...editForm, role: event.target.value as Role })}
                options={Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))}
              />
              <Input
                label="Phone"
                name="edit-phone"
                type="tel"
                value={editForm.phone}
                onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })}
                optional
              />
            </div>
            <Input
              label="Department"
              name="edit-department"
              value={editForm.department}
              onChange={(event) => setEditForm({ ...editForm, department: event.target.value })}
              optional
            />
            <div className="rounded-xl border border-line p-3">
              <Toggle
                checked={editForm.isActive}
                onChange={(value) => setEditForm({ ...editForm, isActive: value })}
                disabled={isSelf(editing)}
                label="Account active"
                description="Deactivated accounts cannot sign in but their emergency history is preserved."
              />
            </div>
            {editError && (
              <div className="rounded-xl border border-danger/20 bg-danger-50 px-3 py-2 text-sm text-danger-700" role="alert">
                {editError}
              </div>
            )}
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => (removing ? undefined : setDeleting(null))}
        title={hardDelete ? 'Permanently delete this account?' : 'Deactivate this account?'}
        description={
          hardDelete
            ? 'This cannot be undone. The server will refuse if the account has emergency, incident or Lost & Found records.'
            : 'The person will be signed out and cannot sign in again. Their history remains available to staff.'
        }
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={removing}>
              Cancel
            </Button>
            <Button variant="danger" loading={removing} onClick={() => void remove()}>
              {hardDelete ? 'Delete permanently' : 'Deactivate account'}
            </Button>
          </>
        }
      >
        {deleting && (
          <div className="space-y-3">
            <div className="rounded-xl bg-canvas px-3 py-2.5 text-sm">
              <p className="font-semibold text-ink">{deleting.name}</p>
              <p className="mt-0.5 text-xs text-muted">
                {deleting.email} · {ROLE_LABELS[deleting.role]}
              </p>
            </div>
            {!deleting.isActive && (
              <label className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-50/50 p-3 text-sm text-danger-700">
                <input
                  type="checkbox"
                  checked={hardDelete}
                  onChange={(event) => setHardDelete(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-danger/40 accent-danger"
                />
                <span>Delete permanently instead of leaving the account deactivated.</span>
              </label>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
