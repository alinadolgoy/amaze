import { useState, useRef } from 'react';
import type {
  AudioAccount,
  AudioBook,
  AudioBookLookupResult,
  AudioBookStatus,
  AudioSourceType
} from '../../types';
import { searchAudioBooksApi } from '../../utils/api';
import {
  BOOK_STATUS_OPTIONS,
  SOURCE_TYPE_OPTIONS,
  getSourceMeta,
  resizeImageToDataUrl
} from './audioMeta';

interface BookModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: AudioAccount[];
  defaultAccountId?: string;
  editingBook?: AudioBook | null;
  onSave: (data: Omit<AudioBook, 'id' | 'createdAt'>, editingId?: string) => Promise<void>;
  onDelete?: (bookId: string) => Promise<void>;
  onCreateAccount: (
    data: Omit<AudioAccount, 'id' | 'createdAt' | 'sortOrder'>
  ) => Promise<AudioAccount>;
}

export function BookModal({
  isOpen,
  onClose,
  accounts,
  defaultAccountId,
  editingBook,
  onSave,
  onDelete,
  onCreateAccount
}: BookModalProps) {
  const initialAccountId =
    editingBook?.accountId || defaultAccountId || accounts[0]?.id || '';

  const [accountId, setAccountId] = useState(initialAccountId);
  const [title, setTitle] = useState(editingBook?.title ?? '');
  const [author, setAuthor] = useState(editingBook?.author ?? '');
  const [releaseDate, setReleaseDate] = useState(editingBook?.releaseDate ?? '');
  const [coverUrl, setCoverUrl] = useState(editingBook?.coverUrl ?? '');
  const [status, setStatus] = useState<AudioBookStatus>(editingBook?.status ?? 'unread');

  // Hybrid cover lookup + manual fallback state
  const [lookupResults, setLookupResults] = useState<AudioBookLookupResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [coverNote, setCoverNote] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  // Quick inline new-account creation
  const [showNewAccountForm, setShowNewAccountForm] = useState(accounts.length === 0);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState<AudioSourceType>('audible');
  const [newAccountActive, setNewAccountActive] = useState(true);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);

  // Submit / delete state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const applyLookupMetadata = (item: AudioBookLookupResult, forceOverwrite: boolean) => {
    setCoverUrl(item.coverUrl);
    setPreviewFailed(false);
    if (forceOverwrite || !author.trim()) {
      setAuthor(item.author);
    }
    if (forceOverwrite || !releaseDate.trim()) {
      setReleaseDate(item.releaseDate);
    }
    if (forceOverwrite && item.title) {
      setTitle(item.title);
    }
  };

  const handleFindCover = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle || isSearching) return;

    setIsSearching(true);
    setErrorMessage(null);
    setCoverNote(null);

    try {
      const { results } = await searchAudioBooksApi(trimmedTitle, author.trim() || undefined);
      setLookupResults(results);
      setHasSearched(true);

      if (results.length > 0 && !coverUrl.trim()) {
        applyLookupMetadata(results[0], false);
        setCoverNote(
          results.length > 1
            ? 'Auto-picked the top match — click any option below to swap, or upload/paste your own.'
            : 'Auto-picked the match below — or upload/paste your own cover.'
        );
      } else if (results.length > 0) {
        setCoverNote('Click any cover below to switch, or upload/paste your own.');
      } else {
        setCoverNote('No online matches found. Paste a screenshot (Cmd+V) or upload an image.');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Cover lookup failed.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleImageFile = async (blob: Blob, sourceLabel: string) => {
    setErrorMessage(null);
    try {
      const dataUrl = await resizeImageToDataUrl(blob, 360);
      setCoverUrl(dataUrl);
      setPreviewFailed(false);
      setCoverNote(sourceLabel);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to process image.');
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          e.preventDefault();
          await handleImageFile(blob, 'Pasted screenshot as cover.');
          return;
        }
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleImageFile(file, 'Uploaded cover image.');
    e.target.value = '';
  };

  const handleQuickCreateAccount = async () => {
    if (!newAccountName.trim() || isCreatingAccount) return;
    setIsCreatingAccount(true);
    setErrorMessage(null);
    try {
      const created = await onCreateAccount({
        name: newAccountName.trim(),
        sourceType: newAccountType,
        isActive: newAccountActive
      });
      setAccountId(created.id);
      setNewAccountName('');
      setShowNewAccountForm(false);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create source.');
    } finally {
      setIsCreatingAccount(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !accountId || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onSave(
        {
          accountId,
          title: title.trim(),
          author: author.trim(),
          releaseDate: releaseDate.trim() || undefined,
          coverUrl: coverUrl.trim() || undefined,
          status
        },
        editingBook?.id
      );
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save audiobook.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingBook || !onDelete || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onDelete(editingBook.id);
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete audiobook.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedLookupItem = lookupResults.find((item) => item.coverUrl === coverUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-[fadeIn_0.15s_ease-out]"
      onClick={onClose}
      onPaste={handlePaste}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="glass bg-[var(--bg-secondary)] w-full max-w-2xl rounded-t-2xl md:rounded-2xl border border-[var(--border-color)] p-6 shadow-2xl max-h-[92vh] overflow-y-auto flex flex-col gap-5"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{editingBook ? '✏️' : '📚'}</span>
            <div>
              <h3 className="text-lg font-bold m-0">
                {editingBook ? 'Edit Audiobook' : 'Add Audiobook'}
              </h3>
              <p className="text-[11px] text-[var(--text-muted)] m-0">
                Look up a cover automatically or paste a screenshot anywhere (Cmd+V)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon-only text-sm cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {errorMessage && (
          <div className="px-3 py-2 rounded-xl text-xs font-medium bg-red-500/10 border border-red-500/30 text-red-400">
            {errorMessage}
          </div>
        )}

        <div className="flex flex-col gap-4">
          {/* Account / Source Picker */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
                Account / Source <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowNewAccountForm((prev) => !prev)}
                className="text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                {showNewAccountForm ? 'Cancel new source' : '+ New source'}
              </button>
            </div>

            {accounts.length > 0 && (
              <select
                required
                className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              >
                {accounts.map((acc) => {
                  const meta = getSourceMeta(acc.sourceType);
                  return (
                    <option key={acc.id} value={acc.id}>
                      {meta.icon} {acc.name} ({meta.label}
                      {!acc.isActive ? ' · Inactive' : ''})
                    </option>
                  );
                })}
              </select>
            )}

            {/* Inline Quick Create Source */}
            {showNewAccountForm && (
              <div className="p-3 rounded-xl bg-[var(--bg-tertiary)]/60 border border-[var(--border-color)] flex flex-col gap-2.5 mt-1">
                <span className="text-[11px] font-bold text-[var(--text-main)]">
                  Create New Source
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    className="form-input text-xs py-2 px-2.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-main)]"
                    value={newAccountType}
                    onChange={(e) => setNewAccountType(e.target.value as AudioSourceType)}
                  >
                    {SOURCE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.icon} {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder={getSourceMeta(newAccountType).placeholder}
                    className="sm:col-span-2 form-input text-xs py-2 px-2.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-main)]"
                    value={newAccountName}
                    onChange={(e) => setNewAccountName(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setNewAccountActive((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                      newAccountActive
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
                        : 'bg-amber-500/15 text-amber-400 border-amber-500/35'
                    }`}
                  >
                    {newAccountActive ? '● Active' : '○ Inactive'}
                  </button>
                  <button
                    type="button"
                    disabled={!newAccountName.trim() || isCreatingAccount}
                    onClick={handleQuickCreateAccount}
                    className="btn btn-primary py-1.5 px-3 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isCreatingAccount ? 'Creating...' : 'Save Source'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Title + Find Cover Button */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
              Book Title <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                required
                placeholder="e.g. Project Hail Mary"
                className="form-input flex-1 text-sm py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
              <button
                type="button"
                disabled={!title.trim() || isSearching}
                onClick={handleFindCover}
                className="btn btn-secondary py-2 px-3.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 disabled:opacity-50 hover:border-[var(--color-primary)]"
              >
                {isSearching ? 'Searching...' : '🔍 Find Cover & Details'}
              </button>
            </div>
          </div>

          {/* Author & Release Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
                Author
              </label>
              <input
                type="text"
                placeholder="e.g. Andy Weir"
                className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
                Release Date
              </label>
              <input
                type="text"
                placeholder="YYYY-MM-DD or YYYY"
                className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
                value={releaseDate}
                onChange={(e) => setReleaseDate(e.target.value)}
              />
            </div>
          </div>

          {/* Reading Status */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="book-modal-status"
              className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]"
            >
              Status
            </label>
            <select
              id="book-modal-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as AudioBookStatus)}
              className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)] cursor-pointer"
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
          </div>

          {/* Cover Section: Live Preview + Manual Fallbacks + Lookup Picker */}
          <div className="flex flex-col gap-3 pt-3 border-t border-[var(--border-color)]">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
                Book Cover
              </span>
              {selectedLookupItem && (
                <button
                  type="button"
                  onClick={() => applyLookupMetadata(selectedLookupItem, true)}
                  className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
                >
                  Apply picked title/author/date
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              {/* Square Cover Preview */}
              <div className="w-28 h-28 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] overflow-hidden shrink-0 flex items-center justify-center">
                {coverUrl && !previewFailed ? (
                  <img
                    src={coverUrl}
                    alt="Selected cover preview"
                    onError={() => setPreviewFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1 text-center p-2 text-[var(--text-muted)]">
                    <span className="text-2xl">🎧</span>
                    <span className="text-[10px]">No cover</span>
                  </div>
                )}
              </div>

              {/* Manual Override Controls */}
              <div className="flex-1 flex flex-col gap-2 w-full">
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-secondary py-1.5 px-3 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    🖼️ Upload Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUrlInput((prev) => !prev)}
                    className="btn btn-secondary py-1.5 px-3 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    🔗 {showUrlInput ? 'Hide URL' : 'Paste Image URL'}
                  </button>
                  {coverUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoverUrl('');
                        setPreviewFailed(false);
                        setCoverNote(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      Clear Cover
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-[var(--text-muted)] m-0">
                  Tip: You can press <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[10px]">Cmd+V</kbd> anywhere in this window to paste a screenshot directly.
                </p>

                {showUrlInput && (
                  <input
                    type="url"
                    placeholder="https://example.com/cover.jpg"
                    className="form-input text-xs w-full py-1.5 px-3 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] font-mono"
                    value={coverUrl}
                    onChange={(e) => {
                      setCoverUrl(e.target.value);
                      setPreviewFailed(false);
                    }}
                  />
                )}

                {coverNote && (
                  <p className="text-[11px] font-medium text-[var(--color-primary)] m-0">
                    {coverNote}
                  </p>
                )}
              </div>
            </div>

            {/* Online Lookup Cover Picker Grid */}
            {hasSearched && lookupResults.length > 0 && (
              <div className="flex flex-col gap-2 mt-1">
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  Online Matches ({lookupResults.length}) — click to pick a different cover:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {lookupResults.map((item, idx) => {
                    const isPicked = coverUrl === item.coverUrl;
                    return (
                      <button
                        key={`${item.coverUrl}-${idx}`}
                        type="button"
                        onClick={() => {
                          applyLookupMetadata(item, false);
                          setCoverNote('Switched cover from online match.');
                        }}
                        className={`group text-left rounded-xl p-1.5 border transition-all cursor-pointer flex flex-col gap-1.5 ${
                          isPicked
                            ? 'bg-[var(--color-primary)]/15 border-[var(--color-primary)] shadow-sm'
                            : 'bg-[var(--bg-tertiary)]/50 border-[var(--border-color)] hover:border-[var(--border-color-hover)]'
                        }`}
                      >
                        <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[var(--bg-primary)]">
                          <img
                            src={item.coverUrl}
                            alt={item.title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                          {isPicked && (
                            <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[var(--color-primary)] text-black text-[11px] font-extrabold flex items-center justify-center shadow">
                              ✓
                            </span>
                          )}
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-semibold">
                            {item.source === 'itunes' ? 'iTunes' : 'OpenLib'}
                          </span>
                        </div>
                        <div className="px-0.5 flex flex-col gap-0.5 min-w-0">
                          <span className="text-[11px] font-bold text-[var(--text-main)] truncate">
                            {item.title}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] truncate">
                            {item.author || 'Unknown'}
                            {item.releaseDate ? ` · ${item.releaseDate.slice(0, 4)}` : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-color)]">
          {editingBook && onDelete ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-400 font-medium">Remove this book?</span>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleDelete}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-red-500 text-white cursor-pointer hover:bg-red-600 disabled:opacity-50"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-tertiary)] text-[var(--text-muted)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/30 cursor-pointer transition-all"
              >
                Delete Book
              </button>
            )
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn btn-secondary py-2 px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim() || !accountId}
              className="btn btn-primary py-2 px-5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editingBook ? 'Save Changes' : 'Add Audiobook'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
