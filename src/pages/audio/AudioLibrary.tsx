import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type {
  AudioAccount,
  AudioBook,
  AudioBookStatus,
  AudioSourceType
} from '../../types';
import {
  getAudioAccountsApi,
  createAudioAccountApi,
  updateAudioAccountApi,
  deleteAudioAccountApi,
  getAudioBooksApi,
  createAudioBookApi,
  updateAudioBookApi,
  deleteAudioBookApi
} from '../../utils/api';
import { getSourceMeta } from './audioMeta';
import { AccountModal } from './AccountModal';
import { BookModal } from './BookModal';
import { BookCard } from './BookCard';

interface ToastState {
  message: string;
  variant: 'success' | 'error';
}

const STATUS_SORT_ORDER: Record<AudioBookStatus, number> = {
  currently_reading: 0,
  unread: 1,
  read: 2
};

export default function AudioLibrary() {
  const [accounts, setAccounts] = useState<AudioAccount[]>([]);
  const [books, setBooks] = useState<AudioBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [hideRead, setHideRead] = useState(false);
  const [onlyCurrentlyReading, setOnlyCurrentlyReading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedAccountIds, setCollapsedAccountIds] = useState<Set<string>>(() => new Set());

  // Modals
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AudioAccount | null>(null);
  const [defaultSourceType, setDefaultSourceType] = useState<AudioSourceType>('audible');

  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<AudioBook | null>(null);
  const [defaultAccountId, setDefaultAccountId] = useState<string | undefined>(undefined);

  // Toast notification state (lives directly on the component)
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, variant: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, variant });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const loadLibrary = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [accountsRes, booksRes] = await Promise.all([
        getAudioAccountsApi(),
        getAudioBooksApi()
      ]);
      setAccounts(accountsRes.accounts);
      setBooks(booksRes.books);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load Audio Library.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getAudioAccountsApi(), getAudioBooksApi()])
      .then(([accountsRes, booksRes]) => {
        if (!cancelled) {
          setAccounts(accountsRes.accounts);
          setBooks(booksRes.books);
          setLoadError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load Audio Library.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Derived statistics
  const stats = useMemo(() => {
    let reading = 0;
    let unread = 0;
    let read = 0;
    for (const book of books) {
      if (book.status === 'currently_reading') reading += 1;
      else if (book.status === 'read') read += 1;
      else unread += 1;
    }
    return {
      total: books.length,
      reading,
      unread,
      read,
      sources: accounts.length
    };
  }, [books, accounts.length]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasAnyFilter = hideRead || onlyCurrentlyReading || normalizedQuery.length > 0;

  const groupedAccounts = useMemo(() => {
    const booksByAccount = new Map<string, AudioBook[]>();
    for (const book of books) {
      const list = booksByAccount.get(book.accountId);
      if (list) list.push(book);
      else booksByAccount.set(book.accountId, [book]);
    }

    return accounts.map((account) => {
      const allAccountBooks = booksByAccount.get(account.id) ?? [];
      const filteredBooks = allAccountBooks.filter((book) => {
        if (onlyCurrentlyReading && book.status !== 'currently_reading') return false;
        if (hideRead && book.status === 'read') return false;
        if (normalizedQuery) {
          const haystack = `${book.title} ${book.author}`.toLowerCase();
          if (!haystack.includes(normalizedQuery)) return false;
        }
        return true;
      });

      const sortedBooks = [...filteredBooks].sort(
        (a, b) => STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status]
      );

      return {
        account,
        totalCount: allAccountBooks.length,
        visibleBooks: sortedBooks
      };
    });
  }, [accounts, books, hideRead, onlyCurrentlyReading, normalizedQuery]);

  const totalVisibleBooks = useMemo(
    () => groupedAccounts.reduce((sum, group) => sum + group.visibleBooks.length, 0),
    [groupedAccounts]
  );

  // Modal helpers
  const openAddAccountModal = (sourceType: AudioSourceType = 'audible') => {
    setEditingAccount(null);
    setDefaultSourceType(sourceType);
    setIsAccountModalOpen(true);
  };

  const openEditAccountModal = (account: AudioAccount) => {
    setEditingAccount(account);
    setDefaultSourceType(account.sourceType);
    setIsAccountModalOpen(true);
  };

  const openAddBookModal = (accountId?: string) => {
    setEditingBook(null);
    setDefaultAccountId(accountId ?? accounts[0]?.id);
    setIsBookModalOpen(true);
  };

  const openEditBookModal = (book: AudioBook) => {
    setEditingBook(book);
    setDefaultAccountId(book.accountId);
    setIsBookModalOpen(true);
  };

  // Account CRUD
  const handleSaveAccount = async (
    data: Omit<AudioAccount, 'id' | 'createdAt' | 'sortOrder'>,
    editingId?: string
  ) => {
    if (editingId) {
      const { account: updated } = await updateAudioAccountApi(editingId, data);
      setAccounts((prev) => prev.map((a) => (a.id === editingId ? updated : a)));
      showToast(`Updated "${updated.name}".`);
    } else {
      const { account: created } = await createAudioAccountApi({
        ...data,
        sortOrder: accounts.length
      });
      setAccounts((prev) => [...prev, created]);
      showToast(`Added source "${created.name}".`);
    }
  };

  const handleQuickCreateAccount = async (
    data: Omit<AudioAccount, 'id' | 'createdAt' | 'sortOrder'>
  ): Promise<AudioAccount> => {
    const { account: created } = await createAudioAccountApi({
      ...data,
      sortOrder: accounts.length
    });
    setAccounts((prev) => [...prev, created]);
    showToast(`Added source "${created.name}".`);
    return created;
  };

  const handleDeleteAccount = async (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    await deleteAudioAccountApi(accountId);
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
    setBooks((prev) => prev.filter((b) => b.accountId !== accountId));
    showToast(`Removed source "${target?.name ?? 'account'}".`);
  };

  // Book CRUD
  const handleSaveBook = async (
    data: Omit<AudioBook, 'id' | 'createdAt'>,
    editingId?: string
  ) => {
    if (editingId) {
      const { book: updated } = await updateAudioBookApi(editingId, data);
      setBooks((prev) => prev.map((b) => (b.id === editingId ? updated : b)));
      showToast(`Updated "${updated.title}".`);
    } else {
      const { book: created } = await createAudioBookApi(data);
      setBooks((prev) => [created, ...prev]);
      showToast(`Added "${created.title}".`);
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    const target = books.find((b) => b.id === bookId);
    await deleteAudioBookApi(bookId);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    showToast(`Removed "${target?.title ?? 'book'}".`);
  };

  const handleStatusChange = async (bookId: string, nextStatus: AudioBookStatus) => {
    const target = books.find((b) => b.id === bookId);
    if (!target || target.status === nextStatus) return;

    setBooks((prev) =>
      prev.map((b) => (b.id === bookId ? { ...b, status: nextStatus } : b))
    );

    try {
      const { book: updated } = await updateAudioBookApi(bookId, { status: nextStatus });
      setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)));
    } catch (err: unknown) {
      setBooks((prev) =>
        prev.map((b) => (b.id === bookId ? { ...b, status: target.status } : b))
      );
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const toggleCollapseAccount = (accountId: string) => {
    setCollapsedAccountIds((prev) => {
      const next = new Set(prev);
      if (next.has(accountId)) next.delete(accountId);
      else next.add(accountId);
      return next;
    });
  };

  const resetFilters = () => {
    setHideRead(false);
    setOnlyCurrentlyReading(false);
    setSearchQuery('');
  };

  const visibleAccountGroups = groupedAccounts.filter((group) => {
    if (onlyCurrentlyReading || normalizedQuery.length > 0) {
      return group.visibleBooks.length > 0;
    }
    return true;
  });

  const editingAccountBookCount = editingAccount
    ? books.filter((b) => b.accountId === editingAccount.id).length
    : 0;

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 pb-16 animate-[fadeIn_0.25s_ease-out]">
      {/* Toast Banner */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border shadow-lg text-xs font-bold backdrop-blur-md animate-[fadeIn_0.15s_ease-out] ${
            toast.variant === 'error'
              ? 'bg-red-950/90 border-red-500/40 text-red-200'
              : 'bg-[var(--bg-secondary)]/95 border-[var(--color-primary)]/40 text-[var(--text-main)]'
          }`}
        >
          {toast.variant === 'error' ? '⚠️ ' : '✓ '}
          {toast.message}
        </div>
      )}

      {/* Header Card */}
      <header className="glass rounded-2xl p-4 md:p-5 border border-[var(--border-color)] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 flex items-center justify-center text-white text-xl shadow-md shrink-0">
            🎧
          </div>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-lg md:text-xl font-extrabold tracking-tight m-0">
              Audio Library
            </h1>
            <p className="text-xs text-[var(--text-muted)] m-0">
              {stats.total} {stats.total === 1 ? 'book' : 'books'} · {stats.sources}{' '}
              {stats.sources === 1 ? 'source' : 'sources'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openAddAccountModal('audible')}
            className="btn btn-secondary py-2 px-3.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            + Add Source
          </button>
          <button
            type="button"
            onClick={() => openAddBookModal()}
            className="btn btn-primary py-2 px-4 rounded-xl text-xs font-bold cursor-pointer shadow-sm"
          >
            + Add Book
          </button>
        </div>
      </header>

      {/* Filter & Search Bar */}
      {accounts.length > 0 && (
        <section className="glass rounded-2xl px-4 py-3 border border-[var(--border-color)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Toggle Switches */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={hideRead}
              onClick={() => setHideRead((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center gap-2 ${
                hideRead
                  ? 'bg-[var(--color-primary)]/15 border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'bg-[var(--bg-tertiary)]/60 border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center text-[10px] ${
                  hideRead
                    ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-black'
                    : 'border-[var(--border-color-hover)]'
                }`}
              >
                {hideRead ? '✓' : ''}
              </span>
              <span>Hide Read</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={onlyCurrentlyReading}
              onClick={() => setOnlyCurrentlyReading((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all flex items-center gap-2 ${
                onlyCurrentlyReading
                  ? 'bg-indigo-500/20 border-indigo-400 text-indigo-300'
                  : 'bg-[var(--bg-tertiary)]/60 border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center text-[10px] ${
                  onlyCurrentlyReading
                    ? 'bg-indigo-400 border-indigo-400 text-black'
                    : 'border-[var(--border-color-hover)]'
                }`}
              >
                {onlyCurrentlyReading ? '✓' : ''}
              </span>
              <span>Currently Reading</span>
            </button>

            {hasAnyFilter && (
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] pl-1">
                <span>
                  Showing {totalVisibleBooks} of {books.length}
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[var(--color-primary)] font-semibold hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72">
            <input
              type="text"
              placeholder="Search title or author..."
              className="form-input w-full text-xs py-2 pl-3 pr-8 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-main)] outline-none focus:border-[var(--color-primary)]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </section>
      )}

      {/* Main Content */}
      {isLoading ? (
        <div className="glass rounded-2xl p-12 border border-[var(--border-color)] flex flex-col items-center justify-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[var(--color-primary)]" />
          <span className="text-xs text-[var(--text-muted)] font-medium">
            Loading your Audio Library...
          </span>
        </div>
      ) : loadError ? (
        <div className="glass rounded-2xl p-8 border border-red-500/30 flex flex-col items-center justify-center gap-3 text-center">
          <span className="text-3xl">⚠️</span>
          <h2 className="text-base font-bold m-0">Could not load Audio Library</h2>
          <p className="text-xs text-[var(--text-muted)] max-w-md m-0">{loadError}</p>
          <button
            type="button"
            onClick={loadLibrary}
            className="btn btn-primary py-2 px-4 rounded-xl text-xs font-bold cursor-pointer mt-1"
          >
            Retry
          </button>
        </div>
      ) : accounts.length === 0 ? (
        <div className="glass rounded-2xl p-10 border border-dashed border-[var(--border-color)] flex flex-col items-center justify-center text-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-3xl">
            🎧
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h2 className="text-lg font-extrabold m-0">Start your Audio Library</h2>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed m-0">
              Group your audiobooks across Audible email accounts (active or inactive), your phone, and Google Drive in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
            <button
              type="button"
              onClick={() => openAddAccountModal('audible')}
              className="btn btn-primary py-2 px-4 rounded-xl text-xs font-bold cursor-pointer"
            >
              🎧 + Add Audible Account
            </button>
            <button
              type="button"
              onClick={() => openAddAccountModal('phone')}
              className="btn btn-secondary py-2 px-4 rounded-xl text-xs font-bold cursor-pointer"
            >
              📱 + Add Phone
            </button>
            <button
              type="button"
              onClick={() => openAddAccountModal('google_drive')}
              className="btn btn-secondary py-2 px-4 rounded-xl text-xs font-bold cursor-pointer"
            >
              ☁️ + Add Google Drive
            </button>
          </div>
        </div>
      ) : visibleAccountGroups.length === 0 ? (
        <div className="glass rounded-2xl p-10 border border-[var(--border-color)] flex flex-col items-center justify-center text-center gap-3">
          <span className="text-3xl">🔍</span>
          <h2 className="text-base font-bold m-0">No matching audiobooks</h2>
          <p className="text-xs text-[var(--text-muted)] max-w-sm m-0">
            No books match your current filter or search criteria.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn btn-secondary py-2 px-4 rounded-xl text-xs font-bold cursor-pointer mt-1"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visibleAccountGroups.map(({ account, totalCount, visibleBooks }) => {
            const sourceMeta = getSourceMeta(account.sourceType);
            const isCollapsed = collapsedAccountIds.has(account.id);

            return (
              <section
                key={account.id}
                className="glass rounded-2xl border border-[var(--border-color)] overflow-hidden shadow-sm"
              >
                {/* Account Group Header */}
                <div className="px-4 py-3 md:px-5 bg-[var(--bg-secondary)]/80 border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCollapseAccount(account.id)}
                    className="flex items-center gap-2.5 text-left cursor-pointer min-w-0 flex-1"
                  >
                    <span className="text-xs text-[var(--text-muted)] w-4 text-center shrink-0">
                      {isCollapsed ? '▶' : '▼'}
                    </span>
                    <span className="text-lg shrink-0" title={sourceMeta.label}>
                      {sourceMeta.icon}
                    </span>
                    <div className="flex flex-col min-w-0 gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm md:text-base font-bold text-[var(--text-main)] truncate m-0">
                          {account.name}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${
                            account.isActive
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              account.isActive ? 'bg-emerald-400' : 'bg-amber-400'
                            }`}
                          />
                          <span>{account.isActive ? 'Active' : 'Inactive'}</span>
                        </span>
                      </div>
                      {account.notes && (
                        <span className="text-[11px] text-[var(--text-muted)] truncate">
                          {account.notes}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-[var(--text-muted)] pr-1">
                      {hasAnyFilter && visibleBooks.length !== totalCount
                        ? `${visibleBooks.length} / ${totalCount}`
                        : totalCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => openAddBookModal(account.id)}
                      className="btn btn-secondary py-1.5 px-2.5 rounded-lg text-xs font-bold cursor-pointer"
                      title={`Add book to ${account.name}`}
                    >
                      + Book
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditAccountModal(account)}
                      className="btn btn-secondary py-1.5 px-2.5 rounded-lg text-xs font-semibold cursor-pointer"
                      title={`Edit ${account.name}`}
                    >
                      Edit
                    </button>
                  </div>
                </div>

                {/* Account Books List */}
                {!isCollapsed && (
                  visibleBooks.length > 0 ? (
                    <div className="divide-y divide-[var(--border-color)]">
                      {visibleBooks.map((book) => (
                        <BookCard
                          key={book.id}
                          book={book}
                          onEdit={openEditBookModal}
                          onStatusChange={handleStatusChange}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="px-4 py-3 md:px-5">
                      {totalCount > 0 && hideRead ? (
                        <p className="text-xs text-[var(--text-muted)] m-0">
                          All {totalCount} {totalCount === 1 ? 'book' : 'books'} in this source{' '}
                          {totalCount === 1 ? 'is' : 'are'} marked Read — hidden by filter.
                        </p>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-[var(--text-muted)]">
                            No audiobooks in this source yet.
                          </span>
                          <button
                            type="button"
                            onClick={() => openAddBookModal(account.id)}
                            className="text-xs font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                          >
                            + Add first book
                          </button>
                        </div>
                      )}
                    </div>
                  )
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Account / Source Modal */}
      <AccountModal
        key={editingAccount ? `edit-account-${editingAccount.id}` : `new-account-${defaultSourceType}`}
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        onSave={handleSaveAccount}
        onDelete={handleDeleteAccount}
        editingAccount={editingAccount}
        bookCount={editingAccountBookCount}
        defaultSourceType={defaultSourceType}
      />

      {/* Book Intake / Edit Modal */}
      <BookModal
        key={
          editingBook
            ? `edit-book-${editingBook.id}`
            : `new-book-${defaultAccountId ?? 'none'}`
        }
        isOpen={isBookModalOpen}
        onClose={() => setIsBookModalOpen(false)}
        accounts={accounts}
        defaultAccountId={defaultAccountId}
        editingBook={editingBook}
        onSave={handleSaveBook}
        onDelete={handleDeleteBook}
        onCreateAccount={handleQuickCreateAccount}
      />
    </div>
  );
}
