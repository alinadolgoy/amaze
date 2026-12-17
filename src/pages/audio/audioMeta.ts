import type { AudioBookStatus, AudioSourceType } from '../../types';

export interface SourceTypeMeta {
  value: AudioSourceType;
  label: string;
  icon: string;
  placeholder: string;
  badgeClass: string;
}

export interface BookStatusMeta {
  value: AudioBookStatus;
  label: string;
  shortLabel: string;
  icon: string;
  activeClass: string;
  badgeClass: string;
}

export const SOURCE_TYPE_OPTIONS: SourceTypeMeta[] = [
  {
    value: 'audible',
    label: 'Audible',
    icon: '🎧',
    placeholder: 'e.g. main@gmail.com',
    badgeClass: 'text-amber-400 bg-amber-500/10 border-amber-500/25'
  },
  {
    value: 'phone',
    label: 'Phone',
    icon: '📱',
    placeholder: 'e.g. My iPhone Downloads',
    badgeClass: 'text-sky-400 bg-sky-500/10 border-sky-500/25'
  },
  {
    value: 'google_drive',
    label: 'Google Drive',
    icon: '☁️',
    placeholder: 'e.g. Google Drive Audiobooks',
    badgeClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
  },
  {
    value: 'other',
    label: 'Other',
    icon: '📂',
    placeholder: 'e.g. Hard Drive / Libby',
    badgeClass: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25'
  }
];

export const BOOK_STATUS_OPTIONS: BookStatusMeta[] = [
  {
    value: 'unread',
    label: 'Unread',
    shortLabel: 'Unread',
    icon: '📘',
    activeClass: 'bg-zinc-500/20 text-[var(--text-main)] border-zinc-400/50',
    badgeClass: 'text-zinc-300 bg-zinc-500/15 border-zinc-500/30'
  },
  {
    value: 'currently_reading',
    label: 'Currently Reading',
    shortLabel: 'Reading',
    icon: '🎧',
    activeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/60',
    badgeClass: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30'
  },
  {
    value: 'read',
    label: 'Read',
    shortLabel: 'Read',
    icon: '✓',
    activeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60',
    badgeClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
  }
];

export function getSourceMeta(type: AudioSourceType): SourceTypeMeta {
  return SOURCE_TYPE_OPTIONS.find((item) => item.value === type) ?? SOURCE_TYPE_OPTIONS[0];
}

export function getStatusMeta(status: AudioBookStatus): BookStatusMeta {
  return BOOK_STATUS_OPTIONS.find((item) => item.value === status) ?? BOOK_STATUS_OPTIONS[0];
}

export function formatReleaseDate(value?: string): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const date = new Date(year, month, day);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  }

  return trimmed;
}

/**
 * Resize an uploaded or pasted image blob to a lightweight data URL
 * so screenshots stay fast and well within payload limits.
 */
export function resizeImageToDataUrl(file: Blob, maxSize = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas context unavailable.'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(objectUrl);

        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        if (dataUrl.startsWith('data:image/png')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        }
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image.'));
    };

    img.src = objectUrl;
  });
}
