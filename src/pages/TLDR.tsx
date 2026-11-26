import { useState, useEffect, useCallback } from 'react';
import {
  getOwlpostDeliveriesApi,
  dismissOwlpostSectionApi,
  deleteOwlpostDeliveryApi
} from '../utils/api';
import type { OwlpostDelivery } from '../types/api';

interface TLDRProps {
  theme?: 'dark' | 'light';
  toggleTheme?: () => void;
}

function formatDeliveryDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  const formatted = date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });

  if (isoDate === todayStr) return `Today · ${formatted}`;
  if (isoDate === yesterdayStr) return `Yesterday · ${formatted}`;
  return formatted;
}

export default function TLDR({ theme, toggleTheme }: TLDRProps) {
  const [deliveries, setDeliveries] = useState<OwlpostDelivery[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadDeliveries = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOwlpostDeliveriesApi();
      setDeliveries(data.deliveries);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load Owlpost.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getOwlpostDeliveriesApi()
      .then((data) => {
        if (!cancelled) {
          setDeliveries(data.deliveries);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load Owlpost.');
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

  const handleDismissSection = async (deliveryId: string, sectionId: string) => {
    const key = `${deliveryId}:${sectionId}`;
    setBusyKey(key);
    setError(null);

    const previous = deliveries;
    // Optimistically remove the section (and the whole delivery if it was the last section)
    setDeliveries((curr) =>
      curr
        .map((d) => {
          if (d.id !== deliveryId) return d;
          return {
            ...d,
            content: {
              ...d.content,
              sections: d.content.sections.filter((s) => s.id !== sectionId)
            }
          };
        })
        .filter((d) => d.content.sections.length > 0)
    );

    try {
      await dismissOwlpostSectionApi(deliveryId, sectionId);
    } catch (err: unknown) {
      setDeliveries(previous);
      setError(err instanceof Error ? err.message : 'Could not dismiss section.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDismissDay = async (deliveryId: string) => {
    setBusyKey(deliveryId);
    setError(null);

    const previous = deliveries;
    setDeliveries((curr) => curr.filter((d) => d.id !== deliveryId));

    try {
      await deleteOwlpostDeliveryApi(deliveryId);
    } catch (err: unknown) {
      setDeliveries(previous);
      setError(err instanceof Error ? err.message : 'Could not dismiss delivery.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-6 md:py-8 animate-[fadeIn_0.3s_ease-out]">
      {/* Top Header */}
      <header className="flex justify-between items-center mb-6 pb-4 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-lg font-bold shadow-md">
            🦉
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl md:text-2xl font-black tracking-tight">Owlpost</h1>
            <span className="text-xs text-[var(--text-muted)]">
              Your morning briefing, stripped of ads &amp; fluff
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDeliveries()}
            disabled={isLoading}
            className="btn btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
            title="Refresh Owlpost"
          >
            {isLoading ? 'Checking...' : '↻ Refresh'}
          </button>
          {toggleTheme && (
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-icon-only text-base cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          )}
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div className="mb-5 px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadDeliveries()}
            className="underline font-semibold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && deliveries.length === 0 && (
        <div className="glass rounded-2xl p-6 md:p-8 border border-[var(--border-color)] flex flex-col gap-4 animate-pulse">
          <div className="h-5 w-40 rounded bg-[var(--bg-tertiary)]" />
          <div className="h-4 w-full rounded bg-[var(--bg-tertiary)]" />
          <div className="h-4 w-4/5 rounded bg-[var(--bg-tertiary)]" />
          <div className="h-24 w-full rounded-xl bg-[var(--bg-tertiary)] mt-2" />
        </div>
      )}

      {/* Caught-Up / Empty State */}
      {!isLoading && deliveries.length === 0 && !error && (
        <div className="glass rounded-2xl p-8 md:p-10 border border-[var(--border-color)] shadow-lg flex flex-col items-center text-center gap-3 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          <span className="text-4xl">🦉</span>
          <h2 className="text-lg font-bold text-[var(--text-main)]">You&apos;re all caught up</h2>
          <p className="text-sm text-[var(--text-muted)] max-w-sm leading-relaxed">
            No unread Owlpost deliveries right now. Your next morning briefing will land here once
            your inbox emails arrive.
          </p>
        </div>
      )}

      {/* Active Deliveries */}
      <div className="flex flex-col gap-8">
        {deliveries.map((delivery) => {
          const isDayBusy = busyKey === delivery.id;
          return (
            <article key={delivery.id} className="flex flex-col gap-4">
              {/* Day Header */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-extrabold tracking-tight text-[var(--text-main)]">
                    {formatDeliveryDate(delivery.delivery_date)}
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-muted)]">
                    {delivery.email_count} {delivery.email_count === 1 ? 'email' : 'emails'}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isDayBusy}
                  onClick={() => void handleDismissDay(delivery.id)}
                  className="btn btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer hover:border-emerald-500/40 hover:text-emerald-400 transition-colors disabled:opacity-50"
                >
                  ✓ Done reading day
                </button>
              </div>

              {/* Top Summary Callout */}
              {delivery.content.summary && (
                <div className="glass rounded-2xl p-5 border border-[var(--border-color)] shadow-sm relative overflow-hidden">
                  <div className="absolute -top-20 -right-20 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-accent)] block mb-1.5">
                    Morning Overview
                  </span>
                  <p className="text-sm leading-relaxed text-[var(--text-main)] font-medium">
                    {delivery.content.summary}
                  </p>
                </div>
              )}

              {/* Categorized Sections */}
              <div className="flex flex-col gap-4">
                {delivery.content.sections.map((section) => {
                  const isSectionBusy = busyKey === `${delivery.id}:${section.id}`;
                  return (
                    <section
                      key={section.id}
                      className="glass rounded-2xl p-5 md:p-6 border border-[var(--border-color)] shadow-sm flex flex-col gap-4"
                    >
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-color)]">
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold text-[var(--text-main)]">
                            {section.category}
                          </h2>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            ({section.items.length})
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={isSectionBusy}
                          onClick={() => void handleDismissSection(delivery.id, section.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-emerald-400 hover:bg-emerald-500/10 border border-transparent hover:border-emerald-500/25 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          ✓ Done reading
                        </button>
                      </div>

                      <ul className="flex flex-col gap-4 list-none p-0 m-0">
                        {section.items.map((item, idx) => (
                          <li key={idx} className="flex flex-col gap-1">
                            <h3 className="text-sm font-bold text-[var(--text-main)] leading-snug">
                              {item.headline}
                            </h3>
                            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                              {item.summary}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
