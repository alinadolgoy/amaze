import { useState } from 'react';
import type { AudioBook, AudioBookStatus } from '../../types';
import { BOOK_STATUS_OPTIONS, formatReleaseDate, getStatusMeta } from './audioMeta';

interface BookCardProps {
  book: AudioBook;
  onEdit: (book: AudioBook) => void;
  onStatusChange: (bookId: string, status: AudioBookStatus) => void;
}

export function BookCard({ book, onEdit, onStatusChange }: BookCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | undefined>(undefined);

  const showImage = Boolean(book.coverUrl) && !(imageFailed && failedUrl === book.coverUrl);
  const formattedDate = formatReleaseDate(book.releaseDate);
  const statusMeta = getStatusMeta(book.status);

  return (
    <article className="group flex items-center gap-3 px-4 py-2.5 md:px-5 hover:bg-[var(--bg-tertiary)]/40 transition-colors">
      {/* Small Cover Thumbnail */}
      <div className="w-11 h-11 rounded-lg bg-[var(--bg-tertiary)] overflow-hidden shrink-0 border border-[var(--border-color)]">
        {showImage ? (
          <img
            src={book.coverUrl}
            alt={`${book.title} cover`}
            loading="lazy"
            onError={() => {
              setImageFailed(true);
              setFailedUrl(book.coverUrl);
            }}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-emerald-500/15">
            <span className="text-base" aria-hidden="true">
              🎧
            </span>
          </div>
        )}
      </div>

      {/* Compact Metadata */}
      <div className="min-w-0 flex-1 flex flex-col gap-0.5">
        <h4
          className="text-sm font-semibold text-[var(--text-main)] truncate m-0"
          title={book.title}
        >
          {book.title}
        </h4>
        <p className="text-xs text-[var(--text-muted)] truncate m-0">
          {book.author || 'Unknown author'}
          {formattedDate ? ` · ${formattedDate}` : ''}
        </p>
      </div>

      {/* Status Dropdown & Edit Action */}
      <div className="flex items-center gap-1.5 shrink-0">
        <select
          value={book.status}
          onChange={(e) => onStatusChange(book.id, e.target.value as AudioBookStatus)}
          aria-label={`Reading status for ${book.title}`}
          className={`text-xs font-semibold rounded-lg py-1.5 px-2.5 border cursor-pointer outline-none focus:border-[var(--color-primary)] transition-colors ${statusMeta.badgeClass}`}
        >
          {BOOK_STATUS_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
              className="bg-[var(--bg-secondary)] text-[var(--text-main)]"
            >
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => onEdit(book)}
          className="p-1.5 rounded-lg text-xs text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-tertiary)] cursor-pointer transition-colors"
          title="Edit book"
          aria-label={`Edit ${book.title}`}
        >
          ✏️
        </button>
      </div>
    </article>
  );
}
