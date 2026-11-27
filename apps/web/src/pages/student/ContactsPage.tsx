import { useState } from 'react';
import { Contact, Mail, Phone, Plus, ShieldCheck, Trash2, UserRoundPen } from 'lucide-react';
import type { TrustedContact } from '@campus/shared';
import { apiErrorMessage, contactApi } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import { Toggle, SectionCard } from '../../components/ui/Controls';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';
import { initials } from '../../lib/utils';

interface ContactForm {
  name: string;
  relation: string;
  phone: string;
  email: string;
  priority: string;
  notifyOnSOS: boolean;
  notifyOnTimer: boolean;
}

const EMPTY_FORM: ContactForm = {
  name: '',
  relation: '',
  phone: '',
  email: '',
  priority: '1',
  notifyOnSOS: true,
  notifyOnTimer: true,
};

export function ContactsPage() {
  const toast = useToast();
  const { data, loading, error, refresh } = useFetch(
    async () => (await contactApi.list()).data,
    [],
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrustedContact | null>(null);
  const [form, setForm] = useState<ContactForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactForm, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<TrustedContact | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (contact: TrustedContact) => {
    setEditing(contact);
    setForm({
      name: contact.name,
      relation: contact.relation,
      phone: contact.phone,
      email: contact.email ?? '',
      priority: String(contact.priority ?? 1),
      notifyOnSOS: contact.notifyOnSOS,
      notifyOnTimer: contact.notifyOnTimer,
    });
    setErrors({});
    setFormError(null);
    setModalOpen(true);
  };

  const validate = () => {
    const next: typeof errors = {};
    if (form.name.trim().length < 2) next.name = 'Enter the contact name.';
    if (form.relation.trim().length < 2) next.relation = 'Enter your relationship (e.g. Sister).';
    const digits = form.phone.replace(/[^\d]/g, '');
    if (digits.length < 7) next.phone = 'Enter a valid phone number.';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFormError(null);
    if (!validate()) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      relation: form.relation.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      priority: Number(form.priority) || 1,
      notifyOnSOS: form.notifyOnSOS,
      notifyOnTimer: form.notifyOnTimer,
    };
    try {
      if (editing) {
        await contactApi.update(editing.id, payload);
        toast.success('Trusted contact updated.');
      } else {
        await contactApi.create(payload);
        toast.success('Trusted contact added.');
      }
      setModalOpen(false);
      await refresh(true);
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setDeleting(true);
    try {
      await contactApi.remove(removing.id);
      toast.success('Trusted contact removed.');
      setRemoving(null);
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Trusted contacts"
        subtitle="People campus security can notify when you raise an SOS or let a safety timer expire."
        back="/home"
        eyebrow="Your safety network"
        actions={
          <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
            Add contact
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {loading && !data ? (
            <div className="space-y-4">
              <CardSkeleton rows={2} />
              <CardSkeleton rows={2} />
            </div>
          ) : error && !data ? (
            <ErrorState message={error} onRetry={() => void refresh()} />
          ) : data && data.length === 0 ? (
            <EmptyState
              icon={Contact}
              title="No trusted contacts yet"
              description="Add a friend, family member or hostel warden so someone is alerted when you need help."
              action={
                <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
                  Add your first contact
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {data?.map((contact) => (
                <li key={contact.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700">
                      {initials(contact.name) || <Contact className="h-5 w-5" aria-hidden />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-ink">{contact.name}</p>
                        <Badge tone="neutral">{contact.relation}</Badge>
                        <span className="text-xs text-muted">Priority {contact.priority}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                        <a href={`tel:${contact.phone}`} className="inline-flex items-center gap-1.5 hover:text-brand-700">
                          <Phone className="h-3.5 w-3.5" aria-hidden /> {contact.phone}
                        </a>
                        {contact.email && (
                          <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-1.5 hover:text-brand-700">
                            <Mail className="h-3.5 w-3.5" aria-hidden /> {contact.email}
                          </a>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {contact.notifyOnSOS && <Badge tone="danger">Notified on SOS</Badge>}
                        {contact.notifyOnTimer && <Badge tone="warning">Notified on timer expiry</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5 self-end sm:self-auto">
                    <Button variant="outline" size="sm" onClick={() => openEdit(contact)} icon={<UserRoundPen className="h-4 w-4" />}>
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-danger-50"
                      onClick={() => setRemoving(contact)}
                      icon={<Trash2 className="h-4 w-4" />}
                      aria-label={`Remove ${contact.name}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <SectionCard title="How contacts are used" description="You stay in control of who is contacted.">
          <ul className="space-y-3 text-sm text-muted">
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
              Emergency SOS alerts notify your trusted contacts only when you enable sharing for that request.
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
              Safety timers can alert a chosen contact if you do not check in before the timer expires.
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
              Contacts are private to you. Campus staff can only see the alerts you choose to share.
            </li>
          </ul>
        </SectionCard>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => (saving ? undefined : setModalOpen(false))}
        title={editing ? 'Edit trusted contact' : 'Add trusted contact'}
        description="Only add people you trust to receive your safety alerts."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => void submit()}>
              {editing ? 'Save changes' : 'Add contact'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              error={errors.name}
              maxLength={80}
              required
            />
            <Input
              label="Relationship"
              placeholder="e.g. Sister, Roommate"
              value={form.relation}
              onChange={(event) => setForm({ ...form, relation: event.target.value })}
              error={errors.relation}
              maxLength={60}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Phone number"
              type="tel"
              placeholder="+92 300 1234567"
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              error={errors.phone}
              inputMode="tel"
              required
            />
            <Input
              label="Email"
              optional
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              error={errors.email}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="contact-priority">
              Contact priority
            </label>
            <select
              id="contact-priority"
              className="field-input"
              value={form.priority}
              onChange={(event) => setForm({ ...form, priority: event.target.value })}
            >
              {Array.from({ length: 9 }).map((_, index) => (
                <option key={index + 1} value={index + 1}>
                  {index === 0 ? '1 - Contact first' : `Priority ${index + 1}`}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-3 rounded-xl bg-canvas p-3.5">
            <Toggle
              label="Notify on SOS"
              description="Send this contact your emergency details when you trigger SOS."
              checked={form.notifyOnSOS}
              onChange={(checked) => setForm({ ...form, notifyOnSOS: checked })}
            />
            <Toggle
              label="Notify when a safety timer expires"
              description="Alert this contact if you do not check in on time."
              checked={form.notifyOnTimer}
              onChange={(checked) => setForm({ ...form, notifyOnTimer: checked })}
            />
          </div>
          {formError && (
            <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
              {formError}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(removing)}
        onClose={() => (deleting ? undefined : setRemoving(null))}
        title="Remove trusted contact?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoving(null)} disabled={deleting}>
              Keep contact
            </Button>
            <Button variant="danger" loading={deleting} onClick={() => void remove()}>
              Remove contact
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          <span className="font-medium text-ink">{removing?.name}</span> will no longer receive alerts about your
          emergencies or safety timers.
        </p>
      </Modal>
    </div>
  );
}
