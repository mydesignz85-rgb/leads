import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  MessageSquare,
  PauseCircle,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Send,
  Unlink,
} from 'lucide-react';
import type { IntegrationSettings, LeadItem, LeadStatus } from '../types/leadping';
import {
  formatClockTime,
  formatRelativeTime,
  getStatusLabel,
  renderAlertTemplate,
  safeTelHref,
} from '../utils/sheetUtils';

type FilterTab = 'all' | 'pending' | 'overdue' | 'snoozed' | 'done';
type SortMode = 'newest' | 'urgent' | 'budget';

interface QueueViewProps {
  leads: LeadItem[];
  settings: IntegrationSettings;
  lastSyncAt: string;
  onMarkDone: (id: string) => void;
  onReopen: (id: string) => void;
  onSnooze: (id: string) => void;
  onSendNudge: (id: string) => void;
  onSimulateRow: () => void;
  onGoToSettings: () => void;
  onCopy: (text: string, label: string) => void;
}

const STATUS_META: Record<
  LeadStatus,
  { label: string; colorClass: string; icon: typeof Clock }
> = {
  pending: {
    label: 'Needs Call',
    colorClass: 'text-light-primary',
    icon: Clock,
  },
  overdue: {
    label: 'Overdue',
    colorClass: 'text-light-error',
    icon: AlertTriangle,
  },
  snoozed: {
    label: 'Snoozed',
    colorClass: 'text-light-secondary',
    icon: PauseCircle,
  },
  done: {
    label: 'Done',
    colorClass: 'text-light-on-surface-variant',
    icon: CheckCircle2,
  },
};

export function QueueView({
  leads,
  settings,
  lastSyncAt,
  onMarkDone,
  onReopen,
  onSnooze,
  onSendNudge,
  onSimulateRow,
  onGoToSettings,
  onCopy,
}: QueueViewProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortMode>('urgent');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const pending = leads.filter((l) => l.status === 'pending').length;
    const overdue = leads.filter((l) => l.status === 'overdue').length;
    const snoozed = leads.filter((l) => l.status === 'snoozed').length;
    const done = leads.filter((l) => l.status === 'done').length;
    return { all: leads.length, pending, overdue, snoozed, done };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = leads.filter((lead) => {
      if (filter !== 'all' && lead.status !== filter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.property.toLowerCase().includes(q) ||
        lead.tabName.toLowerCase().includes(q)
      );
    });

    const priorityRank: Record<LeadStatus, number> = {
      overdue: 0,
      pending: 1,
      snoozed: 2,
      done: 3,
    };

    return [...list].sort((a, b) => {
      if (sortBy === 'budget') return b.budgetNumeric - a.budgetNumeric;
      if (sortBy === 'newest') return b.rowNumber - a.rowNumber;
      const rankDiff = priorityRank[a.status] - priorityRank[b.status];
      if (rankDiff !== 0) return rankDiff;
      return new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime();
    });
  }, [leads, filter, query, sortBy]);

  const statusLabel = getStatusLabel(settings.watcherStatus, settings.syncFrequency);
  const badgeClasses =
    settings.watcherStatus === 'disconnected'
      ? 'bg-light-error-container text-light-on-error-container'
      : settings.watcherStatus === 'paused'
        ? 'bg-light-secondary-container text-light-on-secondary-container'
        : 'bg-light-surface-variant text-light-primary';

  const StatusBadgeIcon =
    settings.watcherStatus === 'disconnected'
      ? Unlink
      : settings.watcherStatus === 'paused'
        ? PauseCircle
        : CheckCircle2;

  const filterTabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'overdue', label: 'Overdue', count: counts.overdue },
    { id: 'pending', label: 'Needs Call', count: counts.pending },
    { id: 'snoozed', label: 'Snoozed', count: counts.snoozed },
    { id: 'done', label: 'Done', count: counts.done },
  ];

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      {/* Page Heading */}
      <section className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface text-balance">
            Lead Reminder Queue
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Incoming rows from your watched spreadsheet, ordered for fast WhatsApp and phone
            follow-up.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToSettings}
          className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 whitespace-nowrap cursor-pointer hover:opacity-90 transition-opacity ${badgeClasses}`}
        >
          <StatusBadgeIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{statusLabel}</span>
        </button>
      </section>

      {/* Summary Metrics Strip (Single hairline container, no nested cards) */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-light-outline-variant">
        <div className="p-gutter-md flex flex-col gap-1">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Needs Follow-up
          </span>
          <span className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {counts.pending + counts.overdue}
          </span>
        </div>
        <div className="p-gutter-md flex flex-col gap-1">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Overdue Escalations
          </span>
          <span
            className={`font-headline text-headline-lg tabular-nums ${
              counts.overdue > 0 ? 'text-light-error' : 'text-light-on-surface'
            }`}
          >
            {counts.overdue}
          </span>
        </div>
        <div className="p-gutter-md flex flex-col gap-1">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Completed Today
          </span>
          <span className="font-headline text-headline-lg text-light-primary tabular-nums">
            {counts.done}
          </span>
        </div>
        <div className="p-gutter-md flex flex-col gap-1">
          <span className="font-body text-body-sm text-light-on-surface-variant">Last Checked</span>
          <span className="font-mono text-mono-md text-light-on-surface tabular-nums mt-1.5">
            {formatClockTime(lastSyncAt)}
          </span>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          {/* Segmented filter tabs */}
          <div
            role="tablist"
            aria-label="Filter leads by status"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-light-surface-container border border-light-outline-variant rounded"
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-sm font-label text-label-md transition-colors duration-state-change whitespace-nowrap cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                    active
                      ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onSimulateRow}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <Plus className="w-4 h-4 text-light-primary" aria-hidden="true" />
            <span>Add Sample Row</span>
          </button>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-gutter-sm">
          <div className="relative flex-1 w-full">
            <Search
              className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lead name, phone, property, or tab…"
              aria-label="Search leads"
              className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded pl-9 pr-4 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <select
            aria-label="Sort leads"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-2 font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary shrink-0 cursor-pointer"
          >
            <option value="urgent">Sort: Most Urgent</option>
            <option value="newest">Sort: Newest Row</option>
            <option value="budget">Sort: Highest Budget</option>
          </select>
        </div>
      </section>

      {/* Queue List */}
      <section className="flex flex-col gap-gutter-sm">
        {filteredLeads.length === 0 ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-headline text-title-lg text-light-on-surface">
              No matching leads in this view
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
              {query || filter !== 'all'
                ? 'Try clearing your search or switching status filters to inspect other spreadsheet rows.'
                : 'Add a sample row or sync your connected Google Sheet to see incoming reminders.'}
            </p>
            <div className="flex items-center gap-gutter-sm mt-2">
              {(query || filter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setFilter('all');
                  }}
                  className="px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={onSimulateRow}
                className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container cursor-pointer"
              >
                Add Sample Row
              </button>
            </div>
          </div>
        ) : (
          filteredLeads.map((lead) => {
            const meta = STATUS_META[lead.status];
            const StatusIcon = meta.icon;
            const isExpanded = expandedId === lead.id;
            const renderedMsg = renderAlertTemplate(settings.alertTemplate, {
              row: lead.rowNumber,
              name: lead.name,
              property: lead.property,
              budget: lead.budget,
              phone: lead.phone,
              tabName: lead.tabName,
            });

            return (
              <article
                key={lead.id}
                className={`bg-light-surface-container-lowest border rounded transition-colors duration-state-change ${
                  lead.status === 'overdue'
                    ? 'border-light-error/50'
                    : 'border-light-outline-variant'
                }`}
              >
                <div className="p-gutter-md sm:px-gutter-lg sm:py-gutter-md flex flex-col gap-gutter-sm">
                  {/* Top Row: Lead Title, Meta & Status */}
                  <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h2
                          className={`font-headline text-title-lg ${
                            lead.status === 'done'
                              ? 'text-light-on-surface-variant line-through'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {lead.name}
                        </h2>
                        <span className="font-mono text-mono-md text-light-primary tabular-nums">
                          {lead.budget}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-body-sm text-light-on-surface-variant">
                        <span className="text-light-on-surface font-medium">{lead.property}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-mono-sm tabular-nums">{lead.tabName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-mono-sm tabular-nums">
                          Row #{lead.rowNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{lead.source}</span>
                      </div>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 font-label text-label-md shrink-0 whitespace-nowrap ${meta.colorClass}`}
                    >
                      <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{meta.label}</span>
                      <span className="text-light-on-surface-variant font-normal font-mono text-mono-sm tabular-nums">
                        · {formatRelativeTime(lead.receivedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Secondary Info & Action Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant/60">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      <a
                        href={safeTelHref(lead.phone)}
                        className="inline-flex items-center gap-1.5 text-light-on-surface hover:text-light-primary hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lead.phone}</span>
                      </a>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {lead.channel === 'sms_fallback' ? 'SMS fallback sent' : 'WhatsApp sent'}
                          {lead.nudgeCount > 1 ? ` (${lead.nudgeCount}×)` : ''}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : lead.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                      >
                        <span>{isExpanded ? 'Hide Log' : 'Details'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>

                      {lead.status !== 'done' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onSendNudge(lead.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                          >
                            <Send className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                            <span>Send Nudge</span>
                          </button>

                          {lead.status !== 'snoozed' && (
                            <button
                              type="button"
                              onClick={() => onSnooze(lead.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                            >
                              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Snooze 15m</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onMarkDone(lead.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary border border-light-primary hover:bg-light-primary-container font-label text-label-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Mark Done</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onReopen(lead.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Re-open</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Delivery History & Rendered Template */}
                {isExpanded && (
                  <div className="border-t border-light-outline-variant bg-light-surface-container-low px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-col gap-gutter-md">
                    {lead.notes && (
                      <div className="flex flex-col gap-1">
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          Sheet Notes
                        </span>
                        <p className="font-body text-body-md text-light-on-surface">{lead.notes}</p>
                      </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          Current Alert Template Text
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopy(renderedMsg, 'Alert message')}
                          className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline cursor-pointer"
                        >
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Copy Message</span>
                        </button>
                      </div>
                      <p className="font-mono text-mono-sm text-light-on-surface leading-relaxed">
                        {renderedMsg}
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5 pt-gutter-sm border-t border-light-outline-variant/60">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Delivery History ({lead.logs.length})
                      </span>
                      <ul className="flex flex-col gap-2">
                        {lead.logs.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 font-body text-body-sm"
                          >
                            <span className="text-light-on-surface">
                              <strong className="font-semibold">
                                {entry.channel === 'sms_fallback' ? 'SMS Fallback' : 'WhatsApp'}
                              </strong>{' '}
                              to <span className="font-mono text-mono-sm">{entry.recipient}</span>{' '}
                              ·{' '}
                              <span className="text-light-on-surface-variant">
                                {entry.status === 'read'
                                  ? 'Read'
                                  : entry.status === 'fallback_sent'
                                    ? 'Fallback sent'
                                    : 'Delivered'}
                              </span>
                            </span>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {formatClockTime(entry.timestamp)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
