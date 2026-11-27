import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PackagePlus } from 'lucide-react';
import { LF_CATEGORIES, LF_CATEGORY_LABELS } from '@campus/shared';
import { lostFoundApi, apiErrorMessage } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input, Select, Textarea } from '../../components/ui/Field';
import { ImageUploader } from '../../components/ui/ImageUploader';

type ItemType = 'lost' | 'found';

interface Errors {
  name?: string;
  category?: string;
  description?: string;
  location?: string;
  date?: string;
}

export function ReportItemPage({ type }: { type: ItemType }) {
  const navigate = useNavigate();
  const toast = useToast();
  const isLost = type === 'lost';

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('');
  const [brand, setBrand] = useState('');
  const [location, setLocation] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [contactPreference, setContactPreference] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: Errors = {};
    if (name.trim().length < 2) next.name = 'Enter the item name.';
    if (!category) next.category = 'Select a category.';
    if (description.trim().length < 5) next.description = 'Add a short description (at least 5 characters).';
    if (location.trim().length < 2) next.location = isLost ? 'Enter where you last saw the item.' : 'Enter where you found the item.';
    if (!date || Number.isNaN(Date.parse(date))) next.date = 'Select the date.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setServerError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const response = await lostFoundApi.create({
        type,
        name: name.trim(),
        category,
        description: description.trim(),
        color: color.trim() || undefined,
        brand: brand.trim() || undefined,
        location: location.trim(),
        currentLocation: !isLost ? currentLocation.trim() || undefined : undefined,
        occurredAt: new Date(date).toISOString(),
        contactPreference: contactPreference.trim() || undefined,
        imageUrls: images,
      });
      const item = response.data;
      toast.success(isLost ? 'Lost item reported.' : 'Found item reported.');
      navigate('/success', {
        replace: true,
        state: {
          title: 'Request Sent Successfully!',
          message: isLost
            ? 'Your lost item report has been submitted. Campus staff will contact you if a match is found.'
            : 'Your found item report has been submitted. Thank you for helping the campus community.',
          referenceId: item.referenceId,
          statusLabel: 'Available',
          submittedAt: item.createdAt,
          icon: 'item',
          primaryAction: { label: 'View Item', to: `/lost-found/${item.id}` },
          homeTo: '/lost-found',
        },
      });
    } catch (error) {
      setServerError(apiErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={isLost ? 'Report a lost item' : 'Report a found item'}
        subtitle={
          isLost
            ? 'Describe the item as clearly as possible so it can be matched with found reports.'
            : 'Thank you for handing in a found item. Provide details so the owner can identify it.'
        }
        back="/lost-found"
        eyebrow="Lost & Found"
      />

      <div className="space-y-5">
        <section className="card space-y-4 p-5">
          <h2 className="text-sm font-semibold text-ink">Item details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Item name"
              placeholder="e.g. Black iPhone 13"
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={errors.name}
              maxLength={120}
              required
            />
            <Select
              label="Category"
              placeholder="Select a category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              options={LF_CATEGORIES.map((value) => ({ value, label: LF_CATEGORY_LABELS[value] }))}
              error={errors.category}
              required
            />
          </div>

          <Textarea
            label="Description"
            placeholder="Include distinguishing details an owner would recognise."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            error={errors.description}
            rows={4}
            maxLength={2000}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Colour" optional placeholder="e.g. Black" value={color} onChange={(event) => setColor(event.target.value)} maxLength={40} />
            <Input label="Brand" optional placeholder="e.g. Apple" value={brand} onChange={(event) => setBrand(event.target.value)} maxLength={60} />
          </div>

          <ImageUploader value={images} onChange={setImages} max={3} label="Photos (optional)" />
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="text-sm font-semibold text-ink">Where and when</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={isLost ? 'Last seen location' : 'Found location'}
              placeholder="e.g. Central Library, 2nd floor"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              error={errors.location}
              maxLength={200}
              required
            />
            <Input
              label={isLost ? 'Date lost' : 'Date found'}
              type="date"
              value={date}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(event) => setDate(event.target.value)}
              error={errors.date}
              required
            />
          </div>
          {!isLost && (
            <Input
              label="Where is the item now?"
              optional
              placeholder="e.g. Handed to Campus Security office"
              value={currentLocation}
              onChange={(event) => setCurrentLocation(event.target.value)}
              maxLength={200}
            />
          )}
          <Input
            label="Contact preference"
            optional
            placeholder="e.g. Email me or call after 5 pm"
            value={contactPreference}
            onChange={(event) => setContactPreference(event.target.value)}
            maxLength={200}
            hint="Only visible to authorised staff who coordinate returns."
          />
        </section>

        {serverError && (
          <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
            {serverError}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button variant="ghost" onClick={() => navigate('/lost-found')} disabled={submitting}>
            Cancel
          </Button>
          <Button size="lg" loading={submitting} onClick={() => void submit()} icon={<PackagePlus className="h-5 w-5" />}>
            {submitting ? 'Submitting report...' : serverError ? 'Retry submission' : isLost ? 'Report lost item' : 'Report found item'}
          </Button>
        </div>
      </div>
    </div>
  );
}
