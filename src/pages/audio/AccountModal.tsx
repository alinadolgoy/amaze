import { useState } from 'react';
import type { AudioAccount, AudioSourceType } from '../../types';
import { SOURCE_TYPE_OPTIONS, getSourceMeta } from './audioMeta';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<AudioAccount, 'id' | 'createdAt' | 'sortOrder'>,
    editingId?: string
  ) => Promise<void>;
  onDelete?: (accountId: string) => Promise<void>;
  editingAccount?: AudioAccount | null;
  bookCount?: number;
  defaultSourceType?: AudioSourceType;
}

export function AccountModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editingAccount,
  bookCount = 0,
  defaultSourceType = 'audible'
}: AccountModalProps) {
  const [sourceType, setSourceType] = useState<AudioSourceType>(
    editingAccount?.sourceType ?? defaultSourceType
  );
  const [name, setName] = useState(editingAccount?.name ?? '');
  const [isActive, setIsActive] = useState(editingAccount?.isActive ?? true);
  const [notes, setNotes] = useState(editingAccount?.notes ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedSourceMeta = getSourceMeta(sourceType);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onSave(
        {
          name: name.trim(),
          sourceType,
          isActive,
          notes: notes.trim() || undefined
        },
        editingAccount?.id
      );
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save source.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingAccount || !onDelete || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onDelete(editingAccount.id);
      onClose();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete source.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-[fadeIn_0.15s_ease-out]"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="glass bg-[var(--bg-secondary)] w-full max-w-lg rounded-t-2xl md:rounded-2xl border border-[var(--border-color)] p-6 shadow-2xl max-h-[90vh] overflow-y-auto flex flex-col gap-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-color)]">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{selectedSourceMeta.icon}</span>
            <h3 className="text-lg font-bold m-0">
              {editingAccount ? 'Edit Audio Source' : 'Add Audio Source'}
            </h3>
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
          {/* Source Type Tiles */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
              Source Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SOURCE_TYPE_OPTIONS.map((option) => {
                const selected = sourceType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSourceType(option.value)}
                    className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                      selected
                        ? 'bg-[var(--color-primary)]/15 border-[var(--color-primary)] text-[var(--text-main)] shadow-sm'
                        : 'bg-[var(--bg-tertiary)]/60 border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-[var(--border-color-hover)]'
                    }`}
                  >
                    <span className="text-lg">{option.icon}</span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account / Source Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
              {sourceType === 'audible' ? 'Account Email or Label' : 'Source Name'}{' '}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder={selectedSourceMeta.placeholder}
              className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          {/* Active / Inactive Toggle */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-tertiary)]/50 border border-[var(--border-color)]">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-bold text-[var(--text-main)]">Account Status</span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {sourceType === 'audible'
                  ? 'Mark inactive for paused or cancelled Audible memberships'
                  : 'Toggle whether this source is currently in use'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsActive((prev) => !prev)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-all flex items-center gap-1.5 ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
                  : 'bg-amber-500/15 text-amber-400 border-amber-500/35'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-amber-400'}`}
              />
              <span>{isActive ? 'Active' : 'Inactive'}</span>
            </button>
          </div>

          {/* Optional Notes */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase tracking-wider font-bold text-[var(--text-muted)]">
              Notes <span className="font-normal text-[10px]">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. US marketplace, 1 credit left, local MP3s..."
              className="form-input text-sm w-full py-2 px-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-color)]">
          {editingAccount && onDelete ? (
            confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-red-400 font-medium">
                  {bookCount > 0
                    ? `Delete source and its ${bookCount} ${bookCount === 1 ? 'book' : 'books'}?`
                    : 'Delete this source?'}
                </span>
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
                Delete Source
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
              disabled={isSubmitting || !name.trim()}
              className="btn btn-primary py-2 px-5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : editingAccount ? 'Save Changes' : 'Add Source'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
