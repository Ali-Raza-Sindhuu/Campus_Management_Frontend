import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Upload, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { resolveMediaUrl } from '@/shared/lib/media';
import { Button } from './Button';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function ImageUploader({
  files,
  onChange,
  maxFiles = 1,
  maxSize = 4,
  accept = IMAGE_TYPES.join(','),
  imageUrl,
  onClearImage,
  onError,
  disabled = false,
  className,
  id,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!files[0]) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(files[0]);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [files]);

  const handleFileChange = (fileList) => {
    if (!fileList?.length) return;
    const candidates = Array.from(fileList);
    const accepted = candidates.filter((file) => IMAGE_TYPES.includes(file.type) && file.size <= maxSize * 1024 * 1024);
    if (accepted.length !== candidates.length) {
      onError?.(`Choose JPG, PNG or WEBP images no larger than ${maxSize} MB.`);
    }
    if (candidates.length > maxFiles) {
      onError?.(`Choose no more than ${maxFiles} ${maxFiles === 1 ? 'image' : 'images'}.`);
    }
    if (accepted.length) onChange(accepted.slice(0, maxFiles));
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const showPreview = previewUrl || resolveMediaUrl(imageUrl);
  const previewName = files[0]?.name ?? 'Current faculty hero image';

  return (
    <div className={cn('space-y-4', className)}>
      <div
        className={cn(
          'cursor-pointer rounded-lg border-2 border-dashed px-5 py-7 text-center transition-colors duration-200 sm:px-8',
          invalid ? 'border-danger-700' : isDragging ? 'border-brand-600 bg-brand-50' : 'border-ink-300 bg-white hover:border-brand-400',
          disabled && 'cursor-not-allowed opacity-60',
        )}
        onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
        onDragLeave={(event) => { event.preventDefault(); setIsDragging(false); }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          if (!disabled) handleFileChange(event.dataTransfer.files);
        }}
        onClick={() => !disabled && fileInputRef.current?.click()}
        onKeyDown={handleKeyDown}
        role="button"
        aria-label="Upload a faculty hero image"
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        tabIndex={disabled ? -1 : 0}
      >
        <input
          ref={fileInputRef}
          id={id}
          type="file"
          accept={accept}
          multiple={maxFiles > 1}
          disabled={disabled}
          tabIndex={-1}
          className="sr-only"
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            handleFileChange(event.target.files);
            event.target.value = '';
          }}
        />
        <div className="flex flex-col items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Upload className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-ink-900">Choose an image or drag it here</p>
            <p className="mt-1 text-sm text-ink-500">JPG, PNG or WEBP. Up to {maxSize} MB.</p>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showPreview && (
          <motion.div
            key={previewUrl ?? imageUrl}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="relative aspect-video max-w-sm overflow-hidden rounded-lg border border-ink-200 bg-ink-50"
          >
            <img src={showPreview} alt={`Preview of ${previewName}`} className="size-full object-cover" />
            {(files.length > 0 || onClearImage) && (
              <Button
                type="button"
                variant="danger"
                size="icon-sm"
                disabled={disabled}
                className="absolute right-2 top-2 rounded-full"
                onClick={() => {
                  if (files.length > 0) onChange([]);
                  else onClearImage?.();
                }}
                aria-label={`Remove ${previewName}`}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
