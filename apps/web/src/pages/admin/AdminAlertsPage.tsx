import { useEffect, useState, type FormEvent } from 'react';
import { BellRing, Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ALERT_CATEGORIES,
  ALERT_SEVERITIES,
  type AlertCategory,
  type AlertSeverity,
  type SafetyAlert,
} from '@campus/shared';
import { alertApi, apiErrorMessage } from '../../lib/api';
import { useFetch } from '../../lib/useFetch';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, relativeTime } from '../../lib/utils';
import { iconByName } from '../../lib/icons';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { Badge } from '../../components/ui/Badge';
import { Toggle } from '../../components/ui/Controls';
import { Modal } from '../../components/ui/Modal';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/ui/States';

interface AlertForm {
  title: string;
  description: string;
  category: AlertCategory;
  severity: AlertSeverity;
  location: string;
  active: boolean;
}

const EMPTY_FORM: AlertForm = {
  title: '',
  description: '',
  category: 'general',
  severity: 'info',
  location: '',
  active: true,
};

export function AdminAlertsPage() {
  const toast = useToast();
  const { subscribe } = useRealtime();
  const [activeFilter, setActiveFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const { data, loading, error, refresh } = useFetch(
    async () =>
      (
        await alertApi.list({
          active: activeFilter === 'all' ? 'all' : activeFilter === 'active' ? undefined : 'false',
          category: categoryFilter === 'all' ? undefined : categoryFilter,
        })
      ).data,
    [activeFilter, categoryFilter],
  );

  useEffect(() => {
    const handlers = ['alert:new', 'alert:update', 'alert:removed'].map((event) =>
      subscribe(event, () => void refresh(true)),
    );
    return () => handlers.forEach((unsubscribe) => unsubscribe());
  }, [subscribe, refresh]);

  const [editing, setEditing] = useState<SafetyAlert | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AlertForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<SafetyAlert | null>(null);
  const [removing, setRemoving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (alert: SafetyAlert) => {
    setEditing(alert);
    setForm({
      title: alert.title,
      description: alert.description,
      category: alert.category,
      severity: alert.severity,
      location: alert.location ?? '',
      active: alert.active,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const update = <K extends keyof AlertForm>(key: K, value: AlertForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (form.title.trim().length < 3) {
      setFormError('Give the alert a clear title of at least 3 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setFormError('Describe the alert in at least 10 characters.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        severity: form.severity,
        location: form.location.trim() || undefined,
        active: form.active,
      };
      if (editing) {
        await alertApi.update(editing.id, body);
        toast.success('Safety alert updated.');
      } else {
        await alertApi.create(body);
        toast.success(form.active ? 'Safety alert published to students.' : 'Safety alert saved as inactive.');
      }
      setFormOpen(false);
      await refresh(true);
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (alert: SafetyAlert) => {
    try {
      await alertApi.update(alert.id, { active: !alert.active });
      toast.success(alert.active ? 'Alert unpublished.' : 'Alert published.');
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setRemoving(true);
    try {
      await alertApi.remove(deleting.id);
      toast.success('Safety alert deleted.');
      setDeleting(null);
      await refresh(true);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Safety alerts"
        subtitle="Publish official campus updates. Active alerts are pushed to every student in real time."
        eyebrow="Staff console"
        actions={
          <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
            New alert
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select
          aria-label="Filter by status"
          value={activeFilter}
          onChange={(event) => setActiveFilter(event.target.value)}
          options={[
            { value: 'all', label: 'All alerts' },
            { value: 'active', label: 'Published' },
            { value: 'inactive', label: 'Inactive' },
          ]}
          className="w-40"
        />
        <Select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          options={[{ value: 'all', label: 'All categories' }, ...ALERT_CATEGORIES.map((item) => ({ value: item.value, label: item.label }))]}
          className="w-48"
        />
      </div>

      {loading && !data ? (
        <CardSkeleton rows={5} />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={() => void refresh()} />
      ) : data && data.length === 0 ? (
        <EmptyState
          icon={BellRing}
          title="No alerts match these filters"
          description="Create an alert to inform students about an emergency, weather event, campus closure or other safety notice."
          action={
            <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
              New alert
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {data?.map((alert) => {
            const categoryMeta = ALERT_CATEGORIES.find((item) => item.value === alert.category);
            const severityMeta = ALERT_SEVERITIES.find((item) => item.value === alert.severity);
            const Icon = iconByName(categoryMeta?.icon);
            return (
              <li key={alert.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={
                        alert.active
                          ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700'
                          : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-canvas text-muted'
                      }
                    >
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-ink sm:text-base">{alert.title}</h2>
                      <p className="mt-0.5 text-xs text-muted">
                        {categoryMeta?.label ?? alert.category} ·{' '}
                        {alert.active ? 'Published' : 'Created'} {formatDateTime(alert.publishedAt)} ·{' '}
                        {relativeTime(alert.publishedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={severityMeta?.tone ?? 'info'}>{severityMeta?.label ?? alert.severity}</Badge>
                    <Badge tone={alert.active ? 'success' : 'neutral'} dot>
                      {alert.active ? 'Published' : 'Inactive'}
                    </Badge>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm text-ink/90">{alert.description}</p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <p className="text-xs text-muted">
                    {alert.location ? `Location: ${alert.location}` : 'No specific location'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => void toggleActive(alert)}>
                      {alert.active ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(alert)}
                      icon={<Pencil className="h-3.5 w-3.5" />}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-danger/30 text-danger hover:bg-danger-50"
                      onClick={() => setDeleting(alert)}
                      icon={<Trash2 className="h-3.5 w-3.5" />}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={formOpen}
        onClose={() => (saving ? undefined : setFormOpen(false))}
        title={editing ? 'Edit safety alert' : 'Publish a safety alert'}
        description="Published alerts appear immediately in the student app and trigger a notification."
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="alert-form" loading={saving} icon={<Megaphone className="h-4 w-4" />}>
              {editing ? 'Save changes' : form.active ? 'Publish alert' : 'Save alert'}
            </Button>
          </>
        }
      >
        <form id="alert-form" onSubmit={(event) => void submit(event)} className="space-y-4">
          <Input
            label="Title"
            name="title"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            maxLength={140}
            placeholder="e.g. Main gate closed due to flooding"
            required
          />
          <Textarea
            label="Description"
            name="description"
            value={form.description}
            onChange={(event) => update('description', event.target.value)}
            maxLength={2000}
            rows={4}
            placeholder="Explain what happened, where to avoid and what students should do."
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              name="category"
              value={form.category}
              onChange={(event) => update('category', event.target.value as AlertCategory)}
              options={ALERT_CATEGORIES.map((item) => ({ value: item.value, label: item.label }))}
            />
            <Select
              label="Severity"
              name="severity"
              value={form.severity}
              onChange={(event) => update('severity', event.target.value as AlertSeverity)}
              options={ALERT_SEVERITIES.map((item) => ({ value: item.value, label: item.label }))}
            />
          </div>
          <Input
            label="Location"
            name="location"
            value={form.location}
            onChange={(event) => update('location', event.target.value)}
            maxLength={160}
            placeholder="e.g. Science Block, Gate 2 (optional)"
            optional
          />
          <div className="rounded-xl border border-line p-3">
            <Toggle
              checked={form.active}
              onChange={(value) => update('active', value)}
              label="Publish immediately"
              description="Students are notified as soon as an alert is published."
            />
          </div>
          {formError && (
            <div className="rounded-xl border border-danger/20 bg-danger-50 px-3 py-2 text-sm text-danger-700" role="alert">
              {formError}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => (removing ? undefined : setDeleting(null))}
        title="Delete this alert?"
        description="The alert disappears from the student app immediately. This cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={removing}>
              Cancel
            </Button>
            <Button variant="danger" loading={removing} onClick={() => void remove()}>
              Delete alert
            </Button>
          </>
        }
      >
        {deleting && (
          <div className="rounded-xl bg-canvas px-3 py-2.5 text-sm">
            <p className="font-semibold text-ink">{deleting.title}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-muted">{deleting.description}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
