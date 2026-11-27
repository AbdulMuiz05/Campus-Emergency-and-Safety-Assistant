import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { uploadApi } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../lib/utils';

interface ImageUploaderProps {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  label?: string;
}

export function ImageUploader({ value, onChange, max = 3, label = 'Photos' }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const remaining = max - value.length;
    if (remaining <= 0) {
      toast.info(`You can add up to ${max} photos.`);
      return;
    }
    const selected = Array.from(files).slice(0, remaining);
    setUploading(true);
    const uploaded: string[] = [];
    for (const file of selected) {
      try {
        const url = await uploadApi.upload(file);
        uploaded.push(url);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Upload failed. Try a smaller image.');
      }
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
    if (uploaded.length) onChange([...value, ...uploaded]);
  };

  return (
    <div>
      <p className="field-label">{label}</p>
      <div className="flex flex-wrap gap-3">
        {value.map((url) => (
          <div key={url} className="relative h-20 w-20 overflow-hidden rounded-xl border border-line">
            <img src={url} alt="Uploaded attachment" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((item) => item !== url))}
              className="absolute right-1 top-1 rounded-full bg-ink/70 p-1 text-white transition hover:bg-danger"
              aria-label="Remove photo"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </div>
        ))}
        {value.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className={cn(
              'flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line bg-canvas text-xs text-muted transition hover:border-brand-300 hover:text-brand-600 disabled:opacity-60',
            )}
          >
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ImagePlus className="h-5 w-5" aria-hidden />}
            {uploading ? 'Uploading' : 'Add'}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => void handleFiles(event.target.files)}
      />
      <p className="mt-1.5 text-xs text-muted">PNG or JPG, up to {max} photos. Photos are optional.</p>
    </div>
  );
}
